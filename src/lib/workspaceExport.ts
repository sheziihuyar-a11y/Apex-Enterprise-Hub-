import type { InquiryRecord, JobApplicationRecord } from '../types/cms';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function formatInquiriesCsv(inquiries: InquiryRecord[]): string {
  const headers = [
    'ID',
    'Date',
    'Full Name',
    'Company',
    'Email',
    'Phone / WhatsApp',
    'Service Category',
    'Preferred Contact Method',
    'Status',
    'Project Details',
  ];

  const rows = inquiries.map((inq) =>
    [
      inq.id,
      inq.createdAt,
      inq.fullName,
      inq.companyName,
      inq.email,
      inq.phone,
      inq.serviceCategory,
      inq.preferredContactMethod,
      inq.status,
      inq.projectDetails,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function buildInquiryDrivePayload(
  inquiries: InquiryRecord[],
  dateIso: string = new Date().toISOString().slice(0, 10),
): {
  boundary: string;
  fileName: string;
  body: string;
} {
  const safeDate = dateIso.replace(/[^0-9-]/g, '') || 'export';
  const suffix =
    inquiries.length === 1
      ? `-${inquiries[0].fullName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 32) || 'record'}`
      : '';
  const fileName = `Apex-Inquiries-${safeDate}${suffix}.csv`;
  const boundary = 'apex_inquiry_multipart_boundary_v1';
  const metadata = JSON.stringify({
    name: fileName,
    mimeType: 'text/csv',
    description: `Apex Enterprise Hub inquiry export (${inquiries.length} record${inquiries.length === 1 ? '' : 's'}).`,
  });
  const csvContent = formatInquiriesCsv(inquiries);

  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: text/csv; charset=UTF-8\r\n\r\n' +
    `${csvContent}\r\n` +
    `--${boundary}--`;

  return { boundary, fileName, body };
}

function sanitizeHeaderLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function encodeUtf8Base64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function buildInquiryGmailMimeMessage(options: {
  toEmail: string;
  subject: string;
  inquiries: InquiryRecord[];
}): string {
  const cleanTo = sanitizeHeaderLine(options.toEmail);
  const cleanSubject = sanitizeHeaderLine(options.subject);

  const lines: string[] = [
    `Apex Enterprise Hub — Customer Inquiries Summary (${options.inquiries.length} record${options.inquiries.length === 1 ? '' : 's'})`,
    `Exported: ${new Date().toISOString()}`,
    '',
  ];

  options.inquiries.forEach((inq, idx) => {
    lines.push(
      `--- Inquiry #${idx + 1} (${inq.status.toUpperCase()}) ---`,
      `Name: ${inq.fullName}`,
      ...(inq.companyName ? [`Company: ${inq.companyName}`] : []),
      `Service: ${inq.serviceCategory}`,
      `Email: ${inq.email}`,
      `Phone / WhatsApp: ${inq.phone}`,
      `Preferred Contact: ${inq.preferredContactMethod}`,
      `Submitted: ${inq.createdAt}`,
      `Details: ${inq.projectDetails}`,
      '',
    );
  });

  const mime = [
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    lines.join('\r\n'),
  ].join('\r\n');

  return encodeUtf8Base64Url(mime);
}

export interface DriveSaveResult {
  id: string;
  name: string;
  webViewLink?: string;
}

export async function saveInquiriesToDrive(
  accessToken: string,
  inquiries: InquiryRecord[],
): Promise<DriveSaveResult> {
  const { boundary, fileName, body } = buildInquiryDrivePayload(inquiries);
  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );

  if (res.status === 401) {
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Failed to save inquiries to Google Drive.');
  }

  const data = (await res.json()) as Partial<DriveSaveResult>;
  return {
    id: data.id || '',
    name: data.name || fileName,
    webViewLink: data.webViewLink,
  };
}

export interface GmailSendResult {
  id: string;
  threadId?: string;
}

export async function sendInquiriesViaGmail(
  accessToken: string,
  toEmail: string,
  inquiries: InquiryRecord[],
): Promise<GmailSendResult> {
  const subject =
    inquiries.length === 1
      ? `Apex Inquiry: ${inquiries[0].fullName} (${inquiries[0].serviceCategory})`
      : `Apex Inquiries Backup (${inquiries.length} records)`;

  const raw = buildInquiryGmailMimeMessage({ toEmail, subject, inquiries });
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (res.status === 401) {
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Failed to send inquiries via Gmail.');
  }

  const data = (await res.json()) as Partial<GmailSendResult>;
  return {
    id: data.id || '',
    threadId: data.threadId,
  };
}

export function formatJobApplicationsCsv(applications: JobApplicationRecord[]): string {
  const headers = [
    'ID',
    'Date',
    'Full Name',
    'Nationality',
    'In / Outside Oman',
    'Position',
    'Experience',
    'Location',
    'Visa Status',
    'Email',
    'Phone / WhatsApp',
    'Portfolio / LinkedIn',
    'CV Filename',
    'Status',
    'Skills & Cover Note',
  ];

  const rows = applications.map((app) =>
    [
      app.id,
      app.createdAt,
      app.fullName,
      app.nationality || '',
      app.omanPresence || '',
      app.position,
      app.experienceYears,
      app.location,
      app.visaStatus,
      app.email,
      app.phone,
      app.portfolioUrl,
      app.cvOriginalName,
      app.status,
      app.coverNote,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function buildJobApplicationDrivePayload(
  applications: JobApplicationRecord[],
  dateIso: string = new Date().toISOString().slice(0, 10),
): {
  boundary: string;
  fileName: string;
  body: string;
} {
  const safeDate = dateIso.replace(/[^0-9-]/g, '') || 'export';
  const suffix =
    applications.length === 1
      ? `-${applications[0].fullName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 32) || 'candidate'}`
      : '';
  const fileName = `Apex-Job-Applications-${safeDate}${suffix}.csv`;
  const boundary = 'apex_jobs_multipart_boundary_v1';
  const metadata = JSON.stringify({
    name: fileName,
    mimeType: 'text/csv',
    description: `Apex Enterprise Hub job applications export (${applications.length} record${applications.length === 1 ? '' : 's'}).`,
  });
  const csvContent = formatJobApplicationsCsv(applications);

  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: text/csv; charset=UTF-8\r\n\r\n' +
    `${csvContent}\r\n` +
    `--${boundary}--`;

  return { boundary, fileName, body };
}

export interface EmailAttachment {
  fileName: string;
  mimeType: string;
  base64Data: string;
}

export function extractBase64FromDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
  const match = /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/.exec((dataUrl || '').trim());
  if (!match) return null;
  return {
    mimeType: match[1],
    base64Data: match[2],
  };
}

export function buildBinaryDrivePayload(options: {
  fileName: string;
  mimeType: string;
  base64Data: string;
  description?: string;
}): {
  boundary: string;
  body: string;
} {
  const safeName = options.fileName.replace(/[\r\n"]/g, '_').trim() || 'candidate-cv.pdf';
  const boundary = 'apex_binary_drive_boundary_v1';
  const metadata = JSON.stringify({
    name: safeName,
    mimeType: options.mimeType || 'application/octet-stream',
    description: options.description || 'Uploaded from Apex Enterprise Hub',
  });
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${options.mimeType || 'application/octet-stream'}\r\n` +
    'Content-Transfer-Encoding: base64\r\n\r\n' +
    `${options.base64Data}\r\n` +
    `--${boundary}--`;
  return { boundary, body };
}

export async function uploadCvFileToDrive(
  accessToken: string,
  options: {
    candidateName: string;
    fileName: string;
    mimeType: string;
    dataUrl: string;
  },
): Promise<DriveSaveResult> {
  const parsed = extractBase64FromDataUrl(options.dataUrl);
  if (!parsed) {
    throw new Error('Invalid CV data format for Google Drive upload.');
  }
  const { boundary, body } = buildBinaryDrivePayload({
    fileName: options.fileName,
    mimeType: options.mimeType || parsed.mimeType,
    base64Data: parsed.base64Data,
    description: `Apex Enterprise Hub candidate CV for ${options.candidateName}`,
  });

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );

  if (res.status === 401) {
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Failed to upload CV file to Google Drive.');
  }

  const data = (await res.json()) as Partial<DriveSaveResult>;
  return {
    id: data.id || '',
    name: data.name || options.fileName,
    webViewLink: data.webViewLink,
  };
}

export function buildJobApplicationGmailMimeMessage(options: {
  toEmail: string;
  subject: string;
  applications: JobApplicationRecord[];
  attachment?: EmailAttachment;
}): string {
  const cleanTo = sanitizeHeaderLine(options.toEmail);
  const cleanSubject = sanitizeHeaderLine(options.subject);

  const lines: string[] = [
    `Apex Enterprise Hub — Job Applications Summary (${options.applications.length} record${options.applications.length === 1 ? '' : 's'})`,
    `Exported: ${new Date().toISOString()}`,
    '',
  ];

  options.applications.forEach((app, idx) => {
    lines.push(
      `--- Candidate #${idx + 1} (${app.status.toUpperCase()}) ---`,
      `Name: ${app.fullName}`,
      ...(app.nationality ? [`Nationality: ${app.nationality}`] : []),
      ...(app.omanPresence ? [`Residency: ${app.omanPresence}`] : []),
      `Position: ${app.position}`,
      `Experience: ${app.experienceYears}`,
      `Location: ${app.location}`,
      `Visa Status: ${app.visaStatus}`,
      `Email: ${app.email}`,
      `Phone / WhatsApp: ${app.phone}`,
      ...(app.portfolioUrl ? [`Portfolio / LinkedIn: ${app.portfolioUrl}`] : []),
      `CV Uploaded: ${app.cvOriginalName}`,
      `Submitted: ${app.createdAt}`,
      `Cover Note / Skills: ${app.coverNote}`,
      '',
    );
  });

  if (options.attachment) {
    const safeFileName = sanitizeHeaderLine(options.attachment.fileName).replace(/"/g, '') || 'candidate-cv.pdf';
    const mixedBoundary = 'apex_gmail_mixed_boundary_v1';
    const mime = [
      `To: ${cleanTo}`,
      `Subject: ${cleanSubject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/mixed; boundary="${mixedBoundary}"`,
      '',
      `--${mixedBoundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      '',
      lines.join('\r\n'),
      '',
      `--${mixedBoundary}`,
      `Content-Type: ${options.attachment.mimeType || 'application/octet-stream'}; name="${safeFileName}"`,
      `Content-Disposition: attachment; filename="${safeFileName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      options.attachment.base64Data,
      `--${mixedBoundary}--`,
    ].join('\r\n');
    return encodeUtf8Base64Url(mime);
  }

  const mime = [
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    lines.join('\r\n'),
  ].join('\r\n');

  return encodeUtf8Base64Url(mime);
}

export async function saveJobApplicationsToDrive(
  accessToken: string,
  applications: JobApplicationRecord[],
): Promise<DriveSaveResult> {
  const { boundary, fileName, body } = buildJobApplicationDrivePayload(applications);
  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );

  if (res.status === 401) {
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Failed to save job applications to Google Drive.');
  }

  const data = (await res.json()) as Partial<DriveSaveResult>;
  return {
    id: data.id || '',
    name: data.name || fileName,
    webViewLink: data.webViewLink,
  };
}

export async function sendJobApplicationsViaGmail(
  accessToken: string,
  toEmail: string,
  applications: JobApplicationRecord[],
  attachment?: EmailAttachment,
): Promise<GmailSendResult> {
  const subject =
    applications.length === 1
      ? `Apex Job Application: ${applications[0].fullName} (${applications[0].position})`
      : `Apex Job Applications Backup (${applications.length} candidates)`;

  const raw = buildJobApplicationGmailMimeMessage({
    toEmail,
    subject,
    applications,
    attachment,
  });
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (res.status === 401) {
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Failed to send job applications via Gmail.');
  }

  const data = (await res.json()) as Partial<GmailSendResult>;
  return {
    id: data.id || '',
    threadId: data.threadId,
  };
}

