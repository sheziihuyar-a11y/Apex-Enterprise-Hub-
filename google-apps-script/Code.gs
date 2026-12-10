/**
 * Apex Enterprise Hub — Zero-Node Google Apps Script Receiver
 * Saves Inquiries & Job Applications (plus CVs in Drive) into Google Sheets and sends Gmail notifications.
 *
 * Setup:
 * 1. Open https://script.new (or attach via Extensions > Apps Script inside your Google Sheet).
 * 2. Paste this entire file and set RECIPIENT_EMAIL / DRIVE_CV_FOLDER_NAME if desired.
 * 3. Click Deploy > New deployment > Select "Web app".
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and set VITE_GOOGLE_APPS_SCRIPT_URL in Cloudflare Pages (or paste it in Admin Settings).
 */

var RECIPIENT_EMAIL = 'apexenterprisehub@gmail.com';
var DRIVE_CV_FOLDER_NAME = 'Apex Enterprise Hub - Candidate CVs';
var SPREADSHEET_NAME = 'Apex Enterprise Hub - Submissions';

function getOrCreateSpreadsheet_() {
  var active = null;
  try {
    active = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {}
  if (active) return active;

  var props = PropertiesService.getScriptProperties();
  var sheetId = props.getProperty('APEX_SPREADSHEET_ID');
  if (sheetId) {
    try {
      return SpreadsheetApp.openById(sheetId);
    } catch (e) {}
  }
  var created = SpreadsheetApp.create(SPREADSHEET_NAME);
  props.setProperty('APEX_SPREADSHEET_ID', created.getId());
  return created;
}

function getOrCreateTab_(ss, tabName, headers) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function saveCvToDriveFolder_(fileName, mimeType, base64Data) {
  if (!base64Data || !fileName) return { url: '', blob: null };
  var folders = DriveApp.getFoldersByName(DRIVE_CV_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_CV_FOLDER_NAME);
  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType || 'application/pdf', fileName);
  var file = folder.createFile(blob);
  return { url: file.getUrl(), blob: blob };
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'Apex Enterprise Hub Apps Script' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    if (data.action === 'ping') {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, message: 'Apps Script connection verified.' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var ss = getOrCreateSpreadsheet_();
    var notifyTo = data.recipientEmail || RECIPIENT_EMAIL;

    if (data.action === 'job_application') {
      var cvResult = saveCvToDriveFolder_(data.cvOriginalName, data.cvMimeType, data.cvBase64);
      var jobSheet = getOrCreateTab_(ss, 'Job Applications', [
        'Reference ID',
        'Submitted At',
        'Full Name',
        'Nationality',
        'Oman Presence',
        'Governorate / Location',
        'Visa Status',
        'Position',
        'Experience',
        'Email',
        'Phone / WhatsApp',
        'Portfolio URL',
        'CV File Name',
        'CV Drive Link',
        'Cover Note',
        'Source'
      ]);

      jobSheet.appendRow([
        data.id || '',
        data.submittedAt || new Date().toISOString(),
        data.fullName || '',
        data.nationality || '',
        data.omanPresence || '',
        data.location || '',
        data.visaStatus || '',
        data.position || '',
        data.experienceYears || '',
        data.email || '',
        data.phone || '',
        data.portfolioUrl || '',
        data.cvOriginalName || '',
        cvResult.url || '',
        data.coverNote || '',
        data.source || 'careers_page'
      ]);

      var jobBody = [
        'New Job Application — Apex Enterprise Hub',
        '========================================',
        'Reference ID: ' + (data.id || ''),
        'Full Name: ' + (data.fullName || ''),
        'Nationality: ' + (data.nationality || ''),
        'Oman Presence: ' + (data.omanPresence || '') + ' (' + (data.location || '') + ')',
        'Visa Status: ' + (data.visaStatus || ''),
        'Applied Role: ' + (data.position || ''),
        'Experience: ' + (data.experienceYears || ''),
        'Email: ' + (data.email || ''),
        'Phone / WhatsApp: ' + (data.phone || ''),
        'Portfolio: ' + (data.portfolioUrl || 'N/A'),
        'CV File: ' + (data.cvOriginalName || 'N/A'),
        cvResult.url ? ('Google Drive CV: ' + cvResult.url) : '',
        '',
        'Skills & Cover Note:',
        data.coverNote || ''
      ].filter(Boolean).join('\n');

      var mailOptions = { replyTo: data.email || notifyTo };
      if (cvResult.blob) {
        mailOptions.attachments = [cvResult.blob];
      }
      MailApp.sendEmail(
        notifyTo,
        'New Job Application: ' + (data.fullName || 'Candidate') + ' (' + (data.position || 'Role') + ')',
        jobBody,
        mailOptions
      );

      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, message: 'Saved to Google Sheet and sent via Gmail.' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Default: Customer Inquiry / Quick Booking
    var inqSheet = getOrCreateTab_(ss, 'Inquiries', [
      'Reference ID',
      'Submitted At',
      'Full Name',
      'Company Name',
      'Email',
      'Phone / WhatsApp',
      'Service Category',
      'Preferred Contact',
      'Project Details',
      'Source'
    ]);

    inqSheet.appendRow([
      data.id || '',
      data.submittedAt || new Date().toISOString(),
      data.fullName || '',
      data.companyName || '',
      data.email || '',
      data.phone || '',
      data.serviceCategory || '',
      data.preferredContactMethod || '',
      data.projectDetails || '',
      data.source || 'contact_form'
    ]);

    var inqBody = [
      'New Client Inquiry — Apex Enterprise Hub',
      '=======================================',
      'Reference ID: ' + (data.id || ''),
      'Full Name: ' + (data.fullName || ''),
      'Company: ' + (data.companyName || 'N/A'),
      'Email: ' + (data.email || ''),
      'Phone / WhatsApp: ' + (data.phone || ''),
      'Service Category: ' + (data.serviceCategory || ''),
      'Preferred Contact: ' + (data.preferredContactMethod || ''),
      '',
      'Project Details:',
      data.projectDetails || ''
    ].join('\n');

    MailApp.sendEmail(
      notifyTo,
      'New Apex Inquiry: ' + (data.fullName || 'Client') + ' (' + (data.serviceCategory || 'Service') + ')',
      inqBody,
      data.email && data.email.indexOf('@') > -1 ? { replyTo: data.email } : undefined
    );

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, message: 'Saved to Google Sheet and sent via Gmail.' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
