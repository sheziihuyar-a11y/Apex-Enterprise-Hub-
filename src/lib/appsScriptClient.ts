import { extractBase64FromDataUrl } from './workspaceExport';
import { getConfiguredAppsScriptUrl, isValidAppsScriptUrl } from './staticConfig';

export interface AppsScriptInquiryPayload {
  action: 'inquiry';
  id: string;
  submittedAt: string;
  source: 'contact_form' | 'ai_quick_book' | 'admin_sync';
  fullName: string;
  companyName?: string;
  email: string;
  phone: string;
  serviceCategory: string;
  preferredContactMethod: string;
  projectDetails: string;
  recipientEmail?: string;
}

export interface AppsScriptJobApplicationPayload {
  action: 'job_application';
  id: string;
  submittedAt: string;
  source: 'careers_page' | 'admin_sync';
  fullName: string;
  nationality: string;
  omanPresence: string;
  location: string;
  visaStatus: string;
  email: string;
  phone: string;
  position: string;
  experienceYears: string;
  portfolioUrl?: string;
  coverNote: string;
  cvOriginalName: string;
  cvSizeBytes: number;
  cvMimeType?: string;
  cvBase64?: string;
  recipientEmail?: string;
}

export type AppsScriptSubmissionPayload =
  | AppsScriptInquiryPayload
  | AppsScriptJobApplicationPayload
  | { action: 'ping'; sentAt: string };

export interface AppsScriptSubmitResult {
  configured: boolean;
  delivered: boolean;
  mode?: 'cors' | 'no-cors';
  error?: string;
  scriptMessage?: string;
}

export function buildAppsScriptJobPayload(
  app: Omit<AppsScriptJobApplicationPayload, 'action' | 'cvMimeType' | 'cvBase64'>,
  cvDataUrl?: string | null,
): AppsScriptJobApplicationPayload {
  let cvMimeType = '';
  let cvBase64 = '';
  if (cvDataUrl) {
    const parsed = extractBase64FromDataUrl(cvDataUrl);
    if (parsed && parsed.base64Data.length <= 6_000_000) {
      cvMimeType = parsed.mimeType;
      cvBase64 = parsed.base64Data;
    }
  }
  return {
    ...app,
    action: 'job_application',
    ...(cvMimeType && cvBase64 ? { cvMimeType, cvBase64 } : {}),
  };
}

/**
 * Posts directly from the browser to a Google Apps Script Web App (`doPost`).
 * Uses `text/plain;charset=utf-8` so Google Apps Script receives the JSON string
 * without triggering failing CORS preflight `OPTIONS` checks.
 * Automatically falls back to `no-cors` if a strict browser blocks reading redirected responses.
 */
export async function submitToAppsScript(
  payload: AppsScriptSubmissionPayload,
  urlOverride?: string,
  fetchFn: typeof fetch = fetch,
): Promise<AppsScriptSubmitResult> {
  const endpoint = (urlOverride ?? getConfiguredAppsScriptUrl()).trim();
  if (!endpoint) {
    return { configured: false, delivered: false };
  }
  if (!isValidAppsScriptUrl(endpoint)) {
    return {
      configured: true,
      delivered: false,
      error: 'Invalid Google Apps Script URL. Expected https://script.google.com/...',
    };
  }

  const serializedBody = JSON.stringify(payload);

  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: serializedBody,
      redirect: 'follow',
    });

    if (!res.ok) {
      return {
        configured: true,
        delivered: false,
        mode: 'cors',
        error: `Google Apps Script returned HTTP ${res.status}.`,
      };
    }

    let scriptMessage: string | undefined;
    try {
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (json && json.ok === false) {
        return {
          configured: true,
          delivered: false,
          mode: 'cors',
          error: json.error || 'Google Apps Script rejected the submission.',
        };
      }
      scriptMessage = json?.message;
    } catch {
      // Plain text or non-JSON ok response is valid
    }

    return {
      configured: true,
      delivered: true,
      mode: 'cors',
      scriptMessage,
    };
  } catch {
    // Retry as opaque no-cors simple POST when Google redirect CORS headers aren't exposed
    try {
      await fetchFn(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: serializedBody,
      });
      return {
        configured: true,
        delivered: true,
        mode: 'no-cors',
      };
    } catch (fallbackErr: unknown) {
      return {
        configured: true,
        delivered: false,
        error:
          fallbackErr instanceof Error
            ? fallbackErr.message
            : 'Network request to Google Apps Script failed.',
      };
    }
  }
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `/**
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
      ].filter(Boolean).join('\\n');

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
    ].join('\\n');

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
`;
