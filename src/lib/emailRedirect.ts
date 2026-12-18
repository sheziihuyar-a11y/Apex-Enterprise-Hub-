export interface EmailLinkParams {
  to: string;
  subject: string;
  body: string;
}

export interface EmailLinkSet {
  mailtoHref: string;
  gmailHref: string;
  outlookHref: string;
  copyText: string;
}

const MOBILE_UA_REGEX = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;

export function isMobileUserAgent(userAgent?: string): boolean {
  const ua =
    typeof userAgent === 'string'
      ? userAgent
      : typeof navigator !== 'undefined'
        ? navigator.userAgent || ''
        : '';
  return MOBILE_UA_REGEX.test(ua);
}

export function buildEmailLinks({ to, subject, body }: EmailLinkParams): EmailLinkSet {
  const cleanTo = to.trim();
  const cleanSubject = subject.trim();
  const cleanBody = body.trim();

  const mailtoHref = `mailto:${cleanTo}?subject=${encodeURIComponent(
    cleanSubject,
  )}&body=${encodeURIComponent(cleanBody)}`;

  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    cleanTo,
  )}&su=${encodeURIComponent(cleanSubject)}&body=${encodeURIComponent(cleanBody)}`;

  const outlookHref = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
    cleanTo,
  )}&subject=${encodeURIComponent(cleanSubject)}&body=${encodeURIComponent(cleanBody)}`;

  const copyText = `To: ${cleanTo}\nSubject: ${cleanSubject}\n\n${cleanBody}`;

  return {
    mailtoHref,
    gmailHref,
    outlookHref,
    copyText,
  };
}

/**
 * On Windows / desktop PCs, `mailto:` often fails when no native desktop mail client is configured
 * or when clicked inside an iframe. Returns Gmail Web Compose on desktop and native `mailto:` on mobile.
 */
export function getPreferredEmailHref(
  params: EmailLinkParams,
  userAgent?: string,
): string {
  const links = buildEmailLinks(params);
  return isMobileUserAgent(userAgent) ? links.mailtoHref : links.gmailHref;
}
