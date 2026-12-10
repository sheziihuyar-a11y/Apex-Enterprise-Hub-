import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Inbox,
  FileText,
  Briefcase,
  Image as ImageIcon,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Upload,
  Eye,
  EyeOff,
  Mail,
  HardDrive,
  ExternalLink,
  X,
  Download,
  Users,
  MapPin,
  Globe,
  Copy,
  Send,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  InquiryRecord,
  InquiryStatus,
  JobApplicationRecord,
  JobApplicationStatus,
  ServiceItem,
  ShowcaseCategory,
  ShowcaseItem,
  SiteContent,
} from '../types/cms';
import {
  filterInquiries,
  filterJobApplications,
  formatFileSize,
  sanitizeSafeUrl,
} from '../lib/validation';
import { apiUrl, parseJsonSafe } from '../lib/apiBase';
import {
  clearWorkspaceAccessToken,
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  signOutWorkspace,
} from '../lib/workspaceAuth';
import {
  buildInquiryDrivePayload,
  buildJobApplicationDrivePayload,
  extractBase64FromDataUrl,
  saveInquiriesToDrive,
  saveJobApplicationsToDrive,
  sendInquiriesViaGmail,
  sendJobApplicationsViaGmail,
  uploadCvFileToDrive,
  type EmailAttachment,
} from '../lib/workspaceExport';
import {
  deleteLocalInquiry,
  deleteLocalJobApplication,
  getLocalCvDataUrl,
  listLocalInquiries,
  listLocalJobApplications,
  loadLocalSiteContent,
  saveLocalSiteContent,
  updateLocalInquiryStatus,
  updateLocalJobApplicationStatus,
} from '../lib/localFallbackStore';
import {
  getConfiguredAppsScriptUrl,
  hasConfiguredStaticAdminPassword,
  isValidAppsScriptUrl,
  saveCustomAppsScriptUrl,
  verifyStaticAdminPassword,
} from '../lib/staticConfig';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  submitToAppsScript,
} from '../lib/appsScriptClient';
import { ApexLogo } from './ApexLogo';

interface AdminDashboardProps {
  initialContent: SiteContent;
  token: string;
  onTokenChange: (nextToken: string) => void;
  onContentSaved: (updated: SiteContent) => void;
  onExitAdmin: () => void;
}

type AdminTab = 'inquiries' | 'applications' | 'sections' | 'services' | 'showcase' | 'settings';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialContent,
  token,
  onTokenChange,
  onContentSaved,
  onExitAdmin,
}) => {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    hasEnvPasscode: boolean;
    claimed: boolean;
    staticMode: boolean;
  }>({ loading: true, hasEnvPasscode: false, claimed: true, staticMode: false });

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('inquiries');
  const [draftContent, setDraftContent] = useState<SiteContent>(initialContent);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => JSON.stringify(initialContent));
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [inquirySearch, setInquirySearch] = useState('');
  const [jobApplications, setJobApplications] = useState<JobApplicationRecord[]>([]);
  const [jobStatusFilter, setJobStatusFilter] = useState<'all' | JobApplicationStatus>('all');
  const [jobSearch, setJobSearch] = useState('');
  const [downloadingCvId, setDownloadingCvId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [previewShowcaseItem, setPreviewShowcaseItem] = useState<ShowcaseItem | null>(null);

  const [workspaceUser, setWorkspaceUser] = useState<User | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const [workspaceMessage, setWorkspaceMessage] = useState('');
  const [workspaceDriveLink, setWorkspaceDriveLink] = useState('');
  const [workspaceError, setWorkspaceError] = useState('');
  const [gmailRecipient, setGmailRecipient] = useState(initialContent.contactInfo.email || '');
  const [appsScriptUrlInput, setAppsScriptUrlInput] = useState(() => getConfiguredAppsScriptUrl());
  const [appsScriptStatusMsg, setAppsScriptStatusMsg] = useState('');
  const [appsScriptErrorMsg, setAppsScriptErrorMsg] = useState('');
  const [appsScriptTesting, setAppsScriptTesting] = useState(false);
  const [copiedScriptCode, setCopiedScriptCode] = useState(false);
  const [showScriptPreview, setShowScriptPreview] = useState(false);
  const [pendingWorkspaceAction, setPendingWorkspaceAction] = useState<{
    type: 'drive' | 'gmail' | 'cv-drive';
    dataset: 'inquiries' | 'applications';
    inquiryRecords?: InquiryRecord[];
    applicationRecords?: JobApplicationRecord[];
    recipient?: string;
    previewFileName?: string;
  } | null>(null);

  const hasUnsavedChanges = JSON.stringify(draftContent) !== savedSnapshot;

  const loadStaticAdminData = () => {
    const localContent = loadLocalSiteContent() || initialContent;
    setDraftContent(localContent);
    setSavedSnapshot(JSON.stringify(localContent));
    setInquiries(listLocalInquiries());
    setJobApplications(listLocalJobApplications());
  };

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/admin/auth-status'))
      .then((res) => parseJsonSafe<{ hasEnvPasscode?: boolean; claimed?: boolean }>(res))
      .then((data) => {
        if (!cancelled && data) {
          setAuthStatus({
            loading: false,
            hasEnvPasscode: Boolean(data.hasEnvPasscode),
            claimed: Boolean(data.claimed),
            staticMode: false,
          });
        } else if (!cancelled) {
          setAuthStatus({
            loading: false,
            hasEnvPasscode: hasConfiguredStaticAdminPassword(),
            claimed: true,
            staticMode: true,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthStatus({
            loading: false,
            hasEnvPasscode: hasConfiguredStaticAdminPassword(),
            claimed: true,
            staticMode: true,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAdminData = async (bearerToken: string) => {
    if (
      authStatus.staticMode ||
      bearerToken === 'static-google-session' ||
      bearerToken === 'static-env-session'
    ) {
      loadStaticAdminData();
      return;
    }
    const headers = { Authorization: `Bearer ${bearerToken}` };
    const [contentRes, inqRes, appsRes] = await Promise.all([
      fetch(apiUrl('/api/admin/content'), { headers }),
      fetch(apiUrl('/api/admin/inquiries'), { headers }),
      fetch(apiUrl('/api/admin/job-applications'), { headers }),
    ]);

    if (contentRes.status === 401 || inqRes.status === 401 || appsRes.status === 401) {
      onTokenChange('');
      return;
    }

    if (contentRes.ok) {
      const fullContent = (await parseJsonSafe<SiteContent>(contentRes)) || initialContent;
      setDraftContent(fullContent);
      setSavedSnapshot(JSON.stringify(fullContent));
    }
    if (inqRes.ok) {
      const inqList = (await parseJsonSafe<InquiryRecord[]>(inqRes)) || [];
      setInquiries(inqList);
    }
    if (appsRes.ok) {
      const appList = (await parseJsonSafe<JobApplicationRecord[]>(appsRes)) || [];
      setJobApplications(appList);
    }
  };

  useEffect(() => {
    if (token) {
      void loadAdminData(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (user, accessToken) => {
        setWorkspaceUser(user);
        setWorkspaceToken(accessToken);
        if (user.email) {
          setGmailRecipient((prev) => prev || user.email || '');
        }
      },
      () => {
        setWorkspaceUser(null);
        setWorkspaceToken(null);
      },
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!previewShowcaseItem && !pendingWorkspaceAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewShowcaseItem(null);
        setPendingWorkspaceAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewShowcaseItem, pendingWorkspaceAction]);

  const handleClaimPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch(apiUrl('/api/admin/bootstrap'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await parseJsonSafe<{ token?: string; error?: string }>(res)) || {};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not initialize administrator password.');
        return;
      }
      onTokenChange(data.token);
      setPassword('');
      setConfirmPassword('');
      await loadAdminData(data.token);
    } catch {
      setAuthError('Network error during administrator setup.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password.trim()) {
      setAuthError('Please enter your administrator password.');
      return;
    }

    if (authStatus.staticMode) {
      if (!hasConfiguredStaticAdminPassword()) {
        setAuthError(
          'VITE_ADMIN_PASSWORD is not configured in Cloudflare Pages environment variables. Sign in with Google below or set VITE_ADMIN_PASSWORD.',
        );
        return;
      }
      if (!verifyStaticAdminPassword(password)) {
        setAuthError('Invalid administrator password.');
        return;
      }
      onTokenChange('static-env-session');
      setPassword('');
      loadStaticAdminData();
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await parseJsonSafe<{ token?: string; error?: string }>(res)) || {};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid administrator password.');
        return;
      }
      onTokenChange(data.token);
      setPassword('');
      await loadAdminData(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveContent = async (
    updatedContent: SiteContent = draftContent,
    previewAfterSave: boolean = false,
  ): Promise<boolean> => {
    setSaveMessage('');
    setSaveError('');
    setSaving(true);
    try {
      if (authStatus.staticMode || token === 'static-google-session') {
        saveLocalSiteContent(updatedContent);
        setDraftContent(updatedContent);
        setSavedSnapshot(JSON.stringify(updatedContent));
        onContentSaved(updatedContent);
        setSaveMessage('Changes saved locally in this browser.');
        if (previewAfterSave) {
          onExitAdmin();
        }
        return true;
      }

      const res = await fetch(apiUrl('/api/admin/content'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedContent),
      });
      const data = (await res.json()) as SiteContent & { error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          onTokenChange('');
        }
        setSaveError(data.error || 'Failed to save changes.');
        return false;
      }
      setDraftContent(data);
      setSavedSnapshot(JSON.stringify(data));
      onContentSaved(data);
      setSaveMessage('Changes saved and published to the live website.');
      if (previewAfterSave) {
        onExitAdmin();
      }
      return true;
    } catch {
      setSaveError('Network error while saving changes.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    file: File,
    uploadKey: string,
    buildNextContent: (url: string, current: SiteContent) => SiteContent,
  ) => {
    setSaveError('');
    setSaveMessage('');
    setUploadingId(uploadKey);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      if (authStatus.staticMode || token === 'static-google-session') {
        const nextContent = buildNextContent(dataUrl, draftContent);
        setDraftContent(nextContent);
        await handleSaveContent(nextContent);
        return;
      }

      const res = await fetch(apiUrl('/api/admin/upload'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setSaveError(data.error || 'Image upload failed.');
        return;
      }
      const nextContent = buildNextContent(data.url, draftContent);
      setDraftContent(nextContent);
      await handleSaveContent(nextContent);
    } catch {
      setSaveError('Failed to upload image.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleUpdateInquiryStatus = async (id: string, status: InquiryStatus) => {
    if (authStatus.staticMode || token === 'static-google-session') {
      const updated = updateLocalInquiryStatus(id, status);
      if (updated) {
        setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
      }
      return;
    }
    const res = await fetch(apiUrl(`/api/admin/inquiries/${id}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = (await res.json()) as InquiryRecord;
      setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (authStatus.staticMode || token === 'static-google-session') {
      deleteLocalInquiry(id);
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    const res = await fetch(apiUrl(`/api/admin/inquiries/${id}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleUpdateJobStatus = async (id: string, status: JobApplicationStatus) => {
    if (authStatus.staticMode || token === 'static-google-session') {
      const updated = updateLocalJobApplicationStatus(id, status);
      if (updated) {
        setJobApplications((prev) => prev.map((item) => (item.id === id ? updated : item)));
      }
      return;
    }
    const res = await fetch(apiUrl(`/api/admin/job-applications/${id}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = (await res.json()) as JobApplicationRecord;
      setJobApplications((prev) => prev.map((item) => (item.id === id ? updated : item)));
    }
  };

  const handleDeleteJobApplication = async (id: string) => {
    if (authStatus.staticMode || token === 'static-google-session') {
      await deleteLocalJobApplication(id);
      setJobApplications((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    const res = await fetch(apiUrl(`/api/admin/job-applications/${id}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setJobApplications((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const loadCvDataUrlForRecord = async (appRecord: JobApplicationRecord): Promise<string | null> => {
    if (authStatus.staticMode || token === 'static-google-session') {
      return getLocalCvDataUrl(appRecord.id);
    }
    const res = await fetch(apiUrl(`/api/admin/job-applications/${appRecord.id}/cv`), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      if (res.status === 401) onTokenChange('');
      return null;
    }
    const blob = await res.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read CV blob'));
      reader.readAsDataURL(blob);
    });
  };

  const handleDownloadCv = async (appRecord: JobApplicationRecord) => {
    setSaveError('');
    setDownloadingCvId(appRecord.id);
    try {
      if (authStatus.staticMode || token === 'static-google-session') {
        const localDataUrl = await getLocalCvDataUrl(appRecord.id);
        if (!localDataUrl) {
          setSaveError('CV file is not available in this browser storage.');
          return;
        }
        const link = document.createElement('a');
        link.href = localDataUrl;
        link.download = appRecord.cvOriginalName || 'candidate-cv.pdf';
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }

      const res = await fetch(apiUrl(`/api/admin/job-applications/${appRecord.id}/cv`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401) onTokenChange('');
        setSaveError('Failed to download candidate CV file.');
        return;
      }
      const blob = await res.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = appRecord.cvOriginalName || 'candidate-cv.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setSaveError('Network error while downloading CV.');
    } finally {
      setDownloadingCvId(null);
    }
  };

  const handleGoogleWorkspaceConnect = async () => {
    setWorkspaceError('');
    setWorkspaceMessage('');
    setWorkspaceDriveLink('');
    setWorkspaceBusy(true);
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace();
      setWorkspaceUser(user);
      setWorkspaceToken(accessToken);
      if (user.email) {
        setGmailRecipient((prev) => prev.trim() || user.email || '');
      }
      setWorkspaceMessage(
        `Connected Google Workspace as ${user.email || user.displayName || 'your account'}.`,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setWorkspaceError(
        msg ||
          'Could not connect Google account. Please allow the sign-in popup and try again.',
      );
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const handleStaticGooglePortalSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace();
      setWorkspaceUser(user);
      setWorkspaceToken(accessToken);
      if (user.email) {
        setGmailRecipient((prev) => prev.trim() || user.email || '');
      }
      loadStaticAdminData();
      onTokenChange('static-google-session');
      setWorkspaceMessage(
        `Signed in via Google (${user.email || user.displayName || 'Account'}). Save directly to Google Drive or Gmail below.`,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setAuthError(
        msg ||
          'Could not sign in with Google. Please allow the sign-in popup and try again.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleWorkspaceDisconnect = async () => {
    setWorkspaceError('');
    setWorkspaceMessage('');
    setWorkspaceDriveLink('');
    await signOutWorkspace();
    setWorkspaceUser(null);
    setWorkspaceToken(null);
  };

  const requestWorkspaceSave = (type: 'drive' | 'gmail', records: InquiryRecord[]) => {
    setWorkspaceError('');
    setWorkspaceMessage('');
    setWorkspaceDriveLink('');
    if (records.length === 0) {
      setWorkspaceError('There are no inquiries selected to save.');
      return;
    }
    if (!workspaceToken) {
      setWorkspaceError('Please sign in with Google first to save inquiries.');
      return;
    }
    if (type === 'gmail') {
      const recipient = (gmailRecipient || workspaceUser?.email || '').trim();
      if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
        setWorkspaceError('Please enter a valid Gmail recipient email address.');
        return;
      }
      setPendingWorkspaceAction({
        type: 'gmail',
        dataset: 'inquiries',
        inquiryRecords: records,
        recipient,
      });
      return;
    }
    const { fileName } = buildInquiryDrivePayload(records);
    setPendingWorkspaceAction({
      type: 'drive',
      dataset: 'inquiries',
      inquiryRecords: records,
      previewFileName: fileName,
    });
  };

  const requestJobWorkspaceSave = (
    type: 'drive' | 'gmail' | 'cv-drive',
    records: JobApplicationRecord[],
  ) => {
    setWorkspaceError('');
    setWorkspaceMessage('');
    setWorkspaceDriveLink('');
    if (records.length === 0) {
      setWorkspaceError('There are no job applications selected to save.');
      return;
    }
    if (!workspaceToken) {
      setWorkspaceError('Please sign in with Google first to save job applications.');
      return;
    }
    if (type === 'gmail') {
      const recipient = (gmailRecipient || workspaceUser?.email || '').trim();
      if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
        setWorkspaceError('Please enter a valid Gmail recipient email address.');
        return;
      }
      setPendingWorkspaceAction({
        type: 'gmail',
        dataset: 'applications',
        applicationRecords: records,
        recipient,
      });
      return;
    }
    if (type === 'cv-drive') {
      setPendingWorkspaceAction({
        type: 'cv-drive',
        dataset: 'applications',
        applicationRecords: [records[0]],
        previewFileName: records[0].cvOriginalName || 'candidate-cv.pdf',
      });
      return;
    }
    const { fileName } = buildJobApplicationDrivePayload(records);
    setPendingWorkspaceAction({
      type: 'drive',
      dataset: 'applications',
      applicationRecords: records,
      previewFileName: fileName,
    });
  };

  const executeConfirmedWorkspaceAction = async () => {
    if (!pendingWorkspaceAction || !workspaceToken) return;
    const action = pendingWorkspaceAction;
    setPendingWorkspaceAction(null);
    setWorkspaceBusy(true);
    setWorkspaceError('');
    setWorkspaceMessage('');
    setWorkspaceDriveLink('');

    try {
      if (action.dataset === 'applications') {
        const records = action.applicationRecords || [];
        if (action.type === 'cv-drive') {
          const target = records[0];
          const cvDataUrl = await loadCvDataUrlForRecord(target);
          if (!cvDataUrl) {
            setWorkspaceError('CV file could not be loaded for Google Drive upload.');
            return;
          }
          const result = await uploadCvFileToDrive(workspaceToken, {
            candidateName: target.fullName,
            fileName: target.cvOriginalName || 'candidate-cv.pdf',
            mimeType: target.cvMimeType || 'application/pdf',
            dataUrl: cvDataUrl,
          });
          setWorkspaceMessage(
            `Uploaded CV (${result.name}) for ${target.fullName} directly to Google Drive.`,
          );
          if (result.webViewLink) {
            setWorkspaceDriveLink(sanitizeSafeUrl(result.webViewLink));
          }
        } else if (action.type === 'drive') {
          const result = await saveJobApplicationsToDrive(workspaceToken, records);
          setWorkspaceMessage(
            `Saved ${records.length} job application${records.length === 1 ? '' : 's'} to Google Drive (${result.name}).`,
          );
          if (result.webViewLink) {
            setWorkspaceDriveLink(sanitizeSafeUrl(result.webViewLink));
          }
        } else {
          const recipient = action.recipient || workspaceUser?.email || '';
          let attachment: EmailAttachment | undefined;
          if (records.length === 1 && records[0].cvSizeBytes <= 4 * 1024 * 1024) {
            const cvDataUrl = await loadCvDataUrlForRecord(records[0]).catch(() => null);
            const parsedCv = cvDataUrl ? extractBase64FromDataUrl(cvDataUrl) : null;
            if (parsedCv) {
              attachment = {
                fileName: records[0].cvOriginalName || 'candidate-cv.pdf',
                mimeType: records[0].cvMimeType || parsedCv.mimeType,
                base64Data: parsedCv.base64Data,
              };
            }
          }
          await sendJobApplicationsViaGmail(workspaceToken, recipient, records, attachment);
          setWorkspaceMessage(
            `Sent ${records.length} job application${records.length === 1 ? '' : 's'}${attachment ? ' (with CV attached)' : ''} via Gmail to ${recipient}.`,
          );
        }
      } else {
        const records = action.inquiryRecords || [];
        if (action.type === 'drive') {
          const result = await saveInquiriesToDrive(workspaceToken, records);
          setWorkspaceMessage(
            `Saved ${records.length} inquiry record${records.length === 1 ? '' : 's'} to Google Drive (${result.name}).`,
          );
          if (result.webViewLink) {
            setWorkspaceDriveLink(sanitizeSafeUrl(result.webViewLink));
          }
        } else {
          const recipient = action.recipient || workspaceUser?.email || '';
          await sendInquiriesViaGmail(workspaceToken, recipient, records);
          setWorkspaceMessage(
            `Sent ${records.length} inquiry record${records.length === 1 ? '' : 's'} via Gmail to ${recipient}.`,
          );
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'GOOGLE_AUTH_EXPIRED') {
        clearWorkspaceAccessToken();
        setWorkspaceToken(null);
        setWorkspaceError('Your Google session expired. Please sign in with Google again.');
      } else {
        setWorkspaceError(
          action.type === 'drive' || action.type === 'cv-drive'
            ? 'Failed to save to Google Drive. Please try again.'
            : 'Failed to send via Gmail. Please try again.',
        );
      }
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const handleAddService = () => {
    const nextNum = String(draftContent.services.length + 1).padStart(2, '0');
    const newSvc: ServiceItem = {
      id: `service-${Date.now()}`,
      number: nextNum,
      category: 'physical',
      title: { en: 'New Service Title', ar: 'عنوان خدمة جديدة' },
      description: { en: 'Concise service overview.', ar: 'وصف مختصر للخدمة.' },
      extendedDescription: {
        en: 'Detailed operational or digital scope description.',
        ar: 'تفاصيل إضافية حول نطاق الخدمة.',
      },
      benefits: {
        en: ['Key deliverable 1', 'Key deliverable 2'],
        ar: ['ميزة رئيسية 1', 'ميزة رئيسية 2'],
      },
      ctaLabel: { en: 'Request Service', ar: 'اطلب الخدمة' },
      dropdownOption: 'Other',
      imageUrl: '',
      visualPreset: 'workforce',
      published: true,
    };
    setDraftContent((prev) => ({
      ...prev,
      services: [...prev.services, newSvc],
    }));
  };

  const handleAddShowcaseItem = () => {
    const newItem: ShowcaseItem = {
      id: `showcase-${Date.now()}`,
      category: 'branding',
      title: { en: 'New Showcase Entry', ar: 'مشروع جديد في المعرض' },
      subtitle: { en: 'Branding & Print · Published Work', ar: 'الهوية والطباعة · عمل منشور' },
      description: {
        en: 'Upload genuine project photography and summarize the deliverable here.',
        ar: 'قم برفع صورة المشروع الفعلية وتلخيص المخرجات هنا.',
      },
      imageUrl: '',
      isPlaceholderSlot: false,
      published: true,
    };
    setDraftContent((prev) => ({
      ...prev,
      showcase: {
        ...prev.showcase,
        items: [newItem, ...prev.showcase.items],
      },
    }));
  };

  // Unauthenticated View: First-Run Setup or Login
  if (!token) {
    return (
      <div className="min-h-screen bg-[#17191D] text-white flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-[#22262C] border border-white/15 rounded-xl p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
            <ApexLogo variant="light" />
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Site</span>
            </button>
          </div>

          {authStatus.loading ? (
            <p className="text-sm text-[#D1D5DB] py-8 text-center">Checking portal status...</p>
          ) : authStatus.staticMode ? (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-xl font-extrabold mb-1">
                  Serverless Admin Portal
                </h1>
                <p className="text-xs text-[#D1D5DB] leading-relaxed">
                  {authStatus.hasEnvPasscode
                    ? 'Running without a Node server. Enter the administrator password configured in Cloudflare Pages (VITE_ADMIN_PASSWORD) or sign in with Google.'
                    : 'Running without a Node server. Sign in with Google to view submissions saved in this browser and export to Drive or Gmail, or configure VITE_ADMIN_PASSWORD in Cloudflare Pages.'}
                </p>
              </div>

              {authStatus.hasEnvPasscode && (
                <form onSubmit={handleLogin} className="space-y-3">
                  <div>
                    <label htmlFor="admin-static-pass" className="block text-xs font-semibold mb-1.5">
                      Administrator Password
                    </label>
                    <input
                      id="admin-static-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-md bg-[#17191D] border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-md transition-colors cursor-pointer"
                  >
                    Sign In to Dashboard
                  </button>
                </form>
              )}

              {authError && (
                <p role="alert" className="text-xs text-[#FCA5A5]">
                  {authError}
                </p>
              )}

              {authStatus.hasEnvPasscode && (
                <div className="flex items-center gap-3 py-1">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[11px] uppercase tracking-wider text-white/50 font-semibold">
                    Or
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={handleStaticGooglePortalSignIn}
                className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 bg-white hover:bg-[#F8F9FA] text-[#1F1F1F] rounded-md text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{authBusy ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : !authStatus.claimed && !authStatus.hasEnvPasscode ? (
            <form onSubmit={handleClaimPassword} className="space-y-4">
              <div>
                <h1 className="font-display text-xl font-extrabold mb-1">
                  Initialize Admin Portal
                </h1>
                <p className="text-xs text-[#D1D5DB] leading-relaxed">
                  Set an administrator password to secure CMS editing, image uploads, and inquiry management.
                </p>
              </div>

              <div>
                <label htmlFor="admin-new-pass" className="block text-xs font-semibold mb-1.5">
                  Create Administrator Password (min. 8 chars)
                </label>
                <input
                  id="admin-new-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-[#17191D] border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                />
              </div>

              <div>
                <label htmlFor="admin-confirm-pass" className="block text-xs font-semibold mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-pass"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-[#17191D] border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs text-[#FCA5A5]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-md transition-colors cursor-pointer"
              >
                {authBusy ? 'Securing Portal...' : 'Set Admin Password & Enter'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="font-display text-xl font-extrabold mb-1">
                  Admin Portal Sign In
                </h1>
                <p className="text-xs text-[#D1D5DB]">
                  Enter your administrator password to manage website copy, services, showcase, and inquiries.
                </p>
              </div>

              <div>
                <label htmlFor="admin-login-pass" className="block text-xs font-semibold mb-1.5">
                  Administrator Password
                </label>
                <input
                  id="admin-login-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-[#17191D] border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-[#E51E26]"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs text-[#FCA5A5]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 text-sm font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-md transition-colors cursor-pointer"
              >
                {authBusy ? 'Signing In...' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const filteredInquiries = filterInquiries(inquiries, inquiryStatusFilter, inquirySearch);
  const filteredJobApplications = filterJobApplications(
    jobApplications,
    jobStatusFilter,
    jobSearch,
  );

  return (
    <div className="min-h-screen bg-[#F1F3F5] text-[#17191D] flex flex-col">
      {/* Top Admin Header */}
      <header className="bg-[#17191D] text-white border-b border-white/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ApexLogo variant="light" />
            <span className="hidden sm:inline text-xs text-white/60 border-s border-white/15 ps-4">
              CMS & Inquiry Console
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {hasUnsavedChanges && (
              <span className="hidden md:inline text-xs font-semibold text-amber-300">
                Unsaved edits
              </span>
            )}
            <button
              type="button"
              onClick={() => handleSaveContent(draftContent, true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white/95 border border-white/25 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{hasUnsavedChanges ? 'Save & Preview' : 'Preview Website'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveContent()}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-md transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save & Publish'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (authStatus.staticMode) {
                  void handleGoogleWorkspaceDisconnect();
                }
                onTokenChange('');
              }}
              aria-label="Sign Out"
              className="p-2 text-white/75 hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {/* Status Toast */}
        {(saveMessage || saveError) && (
          <div
            role="status"
            className={`mb-6 p-3.5 rounded-lg border text-sm flex items-center justify-between ${
              saveError
                ? 'bg-red-50 border-red-200 text-[#991B1B]'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {saveError || saveMessage}
            </span>
            <button
              type="button"
              onClick={() => {
                setSaveMessage('');
                setSaveError('');
              }}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-[#D1D5DB] pb-3">
          {(
            [
              { id: 'inquiries', label: `Inquiries (${inquiries.length})`, icon: Inbox },
              {
                id: 'applications',
                label: `Job Applications (${jobApplications.length})`,
                icon: Users,
              },
              { id: 'sections', label: 'Homepage & Translations', icon: FileText },
              { id: 'services', label: `Services (${draftContent.services.length})`, icon: Briefcase },
              {
                id: 'showcase',
                label: `Work Showcase (${draftContent.showcase.items.length})`,
                icon: ImageIcon,
              },
              { id: 'settings', label: 'Contact, Logo & SEO', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#17191D] text-white'
                    : 'bg-white text-[#292D33] border border-[#E2E6EA] hover:border-[#17191D]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            {/* Google Workspace Backup Bar (Gmail & Google Drive) */}
            <div
              data-testid="workspace-sync-card"
              className="bg-white border border-[#E2E6EA] rounded-xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-extrabold text-[#17191D]">
                    Save Inquiries to Gmail or Google Drive
                  </h2>
                  <p className="text-xs text-[#777D86]">
                    {workspaceToken && workspaceUser
                      ? `Connected as ${workspaceUser.email || workspaceUser.displayName || 'Google Account'}`
                      : 'Sign in with Google to export inquiries as CSV files in Google Drive or email them via Gmail.'}
                  </p>
                </div>

                {!workspaceToken ? (
                  <button
                    type="button"
                    onClick={handleGoogleWorkspaceConnect}
                    disabled={workspaceBusy}
                    data-testid="google-signin-btn"
                    className="inline-flex items-center gap-2.5 px-4 py-2 bg-white hover:bg-[#F8F9FA] text-[#1F1F1F] border border-[#747775]/40 rounded-md text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-60 shrink-0 self-start lg:self-auto"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>{workspaceBusy ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="admin-gmail-recipient" className="sr-only">
                      Gmail recipient email
                    </label>
                    <input
                      id="admin-gmail-recipient"
                      type="email"
                      value={gmailRecipient}
                      onChange={(e) => setGmailRecipient(e.target.value)}
                      placeholder="Gmail recipient email"
                      className="px-3 py-1.5 text-xs rounded-md border border-[#D1D5DB] w-52"
                    />
                    <button
                      type="button"
                      disabled={workspaceBusy || filteredInquiries.length === 0}
                      onClick={() => requestWorkspaceSave('drive', filteredInquiries)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#17191D] hover:bg-[#292D33] disabled:opacity-50 text-white rounded-md transition-colors cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save All to Drive ({filteredInquiries.length})</span>
                    </button>
                    <button
                      type="button"
                      disabled={workspaceBusy || filteredInquiries.length === 0}
                      onClick={() => requestWorkspaceSave('gmail', filteredInquiries)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-50 text-white rounded-md transition-colors cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Send All via Gmail</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGoogleWorkspaceDisconnect}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#777D86] hover:text-[#17191D] border border-[#E2E6EA] rounded-md cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>
                )}
              </div>

              {(workspaceMessage || workspaceError) && (
                <div
                  role="status"
                  className={`p-3 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    workspaceError
                      ? 'bg-red-50 border-red-200 text-[#991B1B]'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <span>{workspaceError || workspaceMessage}</span>
                  {workspaceDriveLink && (
                    <a
                      href={workspaceDriveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                    >
                      <span>Open in Google Drive</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#E2E6EA]">
              <input
                type="search"
                value={inquirySearch}
                onChange={(e) => setInquirySearch(e.target.value)}
                placeholder="Search inquiries by name, company, email, or service..."
                className="w-full sm:max-w-sm px-3.5 py-2 text-sm rounded-md border border-[#D1D5DB]"
              />
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'new', 'reviewed', 'contacted', 'archived'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setInquiryStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                      inquiryStatusFilter === status
                        ? 'bg-[#E51E26] text-white'
                        : 'bg-[#F1F3F5] text-[#292D33]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="bg-white border border-[#E2E6EA] rounded-xl p-12 text-center text-sm text-[#777D86]">
                No inquiries match the current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="bg-white border border-[#E2E6EA] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#777D86]">
                        <span className="font-bold text-sm text-[#17191D]">{inq.fullName}</span>
                        {inq.companyName && <span>· {inq.companyName}</span>}
                        <span>· {inq.serviceCategory}</span>
                        <span>· Via {inq.preferredContactMethod}</span>
                        <span className="font-mono tabular-nums">
                          · {new Date(inq.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-[#292D33]">
                        <span>{inq.email}</span>
                        <span>{inq.phone}</span>
                      </div>
                      <p className="text-sm text-[#292D33] pt-1">{inq.projectDetails}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {workspaceToken && (
                        <>
                          <button
                            type="button"
                            disabled={workspaceBusy}
                            onClick={() => requestWorkspaceSave('drive', [inq])}
                            aria-label={`Save inquiry from ${inq.fullName} to Google Drive`}
                            title="Save to Google Drive"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#17191D] bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer"
                          >
                            <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Drive</span>
                          </button>
                          <button
                            type="button"
                            disabled={workspaceBusy}
                            onClick={() => requestWorkspaceSave('gmail', [inq])}
                            aria-label={`Send inquiry from ${inq.fullName} via Gmail`}
                            title="Send via Gmail"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#E51E26] bg-[#FFF5F5] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Gmail</span>
                          </button>
                        </>
                      )}
                      <select
                        aria-label={`Status for ${inq.fullName}`}
                        value={inq.status}
                        onChange={(e) =>
                          handleUpdateInquiryStatus(inq.id, e.target.value as InquiryStatus)
                        }
                        className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#D1D5DB] bg-white"
                      >
                        <option value="new">New</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="contacted">Contacted</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeleteInquiry(inq.id)}
                        aria-label={`Delete inquiry from ${inq.fullName}`}
                        className="p-2 text-[#777D86] hover:text-[#E51E26] rounded-md border border-[#E2E6EA] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: JOB APPLICATIONS */}
        {activeTab === 'applications' && (
          <div className="space-y-4">
            {/* Google Workspace Backup Bar (Gmail & Google Drive) */}
            <div className="bg-white border border-[#E2E6EA] rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-extrabold text-[#17191D]">
                    Save Job Applications to Gmail or Google Drive
                  </h2>
                  <p className="text-xs text-[#777D86]">
                    {workspaceToken && workspaceUser
                      ? `Connected as ${workspaceUser.email || workspaceUser.displayName || 'Google Account'}`
                      : 'Sign in with Google to export job applicant summaries to Google Drive or send via Gmail.'}
                  </p>
                </div>

                {!workspaceToken ? (
                  <button
                    type="button"
                    onClick={handleGoogleWorkspaceConnect}
                    disabled={workspaceBusy}
                    className="inline-flex items-center gap-2.5 px-4 py-2 bg-white hover:bg-[#F8F9FA] text-[#1F1F1F] border border-[#747775]/40 rounded-md text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-60 shrink-0 self-start lg:self-auto"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>{workspaceBusy ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="admin-jobs-gmail-recipient" className="sr-only">
                      Gmail recipient email
                    </label>
                    <input
                      id="admin-jobs-gmail-recipient"
                      type="email"
                      value={gmailRecipient}
                      onChange={(e) => setGmailRecipient(e.target.value)}
                      placeholder="Gmail recipient email"
                      className="px-3 py-1.5 text-xs rounded-md border border-[#D1D5DB] w-52"
                    />
                    <button
                      type="button"
                      disabled={workspaceBusy || filteredJobApplications.length === 0}
                      onClick={() => requestJobWorkspaceSave('drive', filteredJobApplications)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#17191D] hover:bg-[#292D33] disabled:opacity-50 text-white rounded-md transition-colors cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save All to Drive ({filteredJobApplications.length})</span>
                    </button>
                    <button
                      type="button"
                      disabled={workspaceBusy || filteredJobApplications.length === 0}
                      onClick={() => requestJobWorkspaceSave('gmail', filteredJobApplications)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#E51E26] hover:bg-[#c8181f] disabled:opacity-50 text-white rounded-md transition-colors cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Send All via Gmail</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGoogleWorkspaceDisconnect}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#777D86] hover:text-[#17191D] border border-[#E2E6EA] rounded-md cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>
                )}
              </div>

              {(workspaceMessage || workspaceError) && (
                <div
                  role="status"
                  className={`p-3 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    workspaceError
                      ? 'bg-red-50 border-red-200 text-[#991B1B]'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <span>{workspaceError || workspaceMessage}</span>
                  {workspaceDriveLink && (
                    <a
                      href={workspaceDriveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                    >
                      <span>Open in Google Drive</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#E2E6EA]">
              <input
                type="search"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search by name, nationality, In/Outside Oman, role, location, or skills..."
                className="w-full sm:max-w-sm px-3.5 py-2 text-sm rounded-md border border-[#D1D5DB]"
              />
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'new', 'reviewed', 'shortlisted', 'rejected'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setJobStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                      jobStatusFilter === status
                        ? 'bg-[#E51E26] text-white'
                        : 'bg-[#F1F3F5] text-[#292D33]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredJobApplications.length === 0 ? (
              <div className="bg-white border border-[#E2E6EA] rounded-xl p-12 text-center text-sm text-[#777D86]">
                {jobApplications.length === 0
                  ? 'No job applications received yet. Applications submitted on the Careers page will appear here.'
                  : 'No job applications match the current filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredJobApplications.map((appItem) => {
                  const safePortfolio = sanitizeSafeUrl(appItem.portfolioUrl);
                  const presenceLabel = appItem.omanPresence || 'In Oman';
                  const isOutsideOman = presenceLabel === 'Outside Oman';
                  return (
                    <div
                      key={appItem.id}
                      className="bg-white border border-[#E2E6EA] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#777D86]">
                          <span className="font-bold text-sm text-[#17191D]">{appItem.fullName}</span>
                          <span className="font-semibold text-[#E51E26]">· {appItem.position}</span>
                          <span>· {appItem.experienceYears}</span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                              isOutsideOman
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {presenceLabel}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {appItem.location}
                          </span>
                          <span className="font-mono tabular-nums">
                            · {new Date(appItem.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#292D33]">
                          {appItem.nationality && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#17191D]">
                              <Globe className="w-3 h-3 text-[#777D86]" aria-hidden="true" />
                              Nationality: {appItem.nationality}
                            </span>
                          )}
                          <span>{appItem.email}</span>
                          <span>{appItem.phone}</span>
                          <span>Visa: {appItem.visaStatus}</span>
                          {safePortfolio && (
                            <a
                              href={safePortfolio}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#E51E26] font-semibold underline"
                            >
                              <span>Portfolio / Profile</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <p className="text-sm text-[#292D33] leading-relaxed">{appItem.coverNote}</p>

                        <p className="text-xs text-[#5A606A] font-mono tabular-nums">
                          CV: {appItem.cvOriginalName} ({formatFileSize(appItem.cvSizeBytes)})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={downloadingCvId === appItem.id}
                          onClick={() => handleDownloadCv(appItem)}
                          aria-label={`Download CV for ${appItem.fullName}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#17191D] hover:bg-[#E51E26] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {downloadingCvId === appItem.id ? 'Downloading...' : 'Download CV'}
                          </span>
                        </button>

                        {workspaceToken && (
                          <>
                            <button
                              type="button"
                              disabled={workspaceBusy}
                              onClick={() => requestJobWorkspaceSave('cv-drive', [appItem])}
                              aria-label={`Upload CV for ${appItem.fullName} to Google Drive`}
                              title="Upload CV File to Google Drive"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#17191D] bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer"
                            >
                              <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>CV to Drive</span>
                            </button>
                            <button
                              type="button"
                              disabled={workspaceBusy}
                              onClick={() => requestJobWorkspaceSave('drive', [appItem])}
                              aria-label={`Save application CSV from ${appItem.fullName} to Google Drive`}
                              title="Save Summary CSV to Google Drive"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#17191D] bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>CSV Drive</span>
                            </button>
                            <button
                              type="button"
                              disabled={workspaceBusy}
                              onClick={() => requestJobWorkspaceSave('gmail', [appItem])}
                              aria-label={`Send application from ${appItem.fullName} via Gmail`}
                              title="Send via Gmail"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#E51E26] bg-[#FFF5F5] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Gmail</span>
                            </button>
                          </>
                        )}

                        <select
                          aria-label={`Status for ${appItem.fullName}`}
                          value={appItem.status}
                          onChange={(e) =>
                            handleUpdateJobStatus(
                              appItem.id,
                              e.target.value as JobApplicationStatus,
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#D1D5DB] bg-white"
                        >
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="rejected">Rejected</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDeleteJobApplication(appItem.id)}
                          aria-label={`Delete application from ${appItem.fullName}`}
                          className="p-2 text-[#777D86] hover:text-[#E51E26] rounded-md border border-[#E2E6EA] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: HOMEPAGE & TRANSLATIONS */}
        {activeTab === 'sections' && (
          <div className="space-y-6">
            {/* Hero Section Editor */}
            <div className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold">Hero Section (EN / AR)</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Hero Kicker (EN)</label>
                  <input
                    type="text"
                    value={draftContent.hero.kicker.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        hero: {
                          ...draftContent.hero,
                          kicker: { ...draftContent.hero.kicker, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Hero Kicker (AR)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={draftContent.hero.kicker.ar}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        hero: {
                          ...draftContent.hero,
                          kicker: { ...draftContent.hero.kicker, ar: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Headline Lead (EN)</label>
                  <input
                    type="text"
                    value={draftContent.hero.headlineLine1.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        hero: {
                          ...draftContent.hero,
                          headlineLine1: { ...draftContent.hero.headlineLine1, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Headline Lead (AR)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={draftContent.hero.headlineLine1.ar}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        hero: {
                          ...draftContent.hero,
                          headlineLine1: { ...draftContent.hero.headlineLine1, ar: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Hero Description (EN)</label>
                  <textarea
                    rows={3}
                    value={draftContent.hero.description.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        hero: {
                          ...draftContent.hero,
                          description: { ...draftContent.hero.description, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Hero Description (AR)</label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={draftContent.hero.description.ar}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        hero: {
                          ...draftContent.hero,
                          description: { ...draftContent.hero.description, ar: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#F1F3F5] flex flex-wrap items-center gap-4">
                {sanitizeSafeUrl(draftContent.hero.imageUrl) && (
                  <img
                    src={sanitizeSafeUrl(draftContent.hero.imageUrl)}
                    alt="Hero visual preview"
                    className="w-24 h-16 object-cover rounded-md border border-[#D1D5DB]"
                  />
                )}
                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingId === 'hero-img' ? 'Uploading...' : 'Upload Hero Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) {
                        handleImageUpload(file, 'hero-img', (url, current) => ({
                          ...current,
                          hero: { ...current.hero, imageUrl: url },
                        }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* About & CTA Editors */}
            <div className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold">About & Call-to-Action Copy</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">About Heading (EN)</label>
                  <input
                    type="text"
                    value={draftContent.about.heading.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        about: {
                          ...draftContent.about,
                          heading: { ...draftContent.about.heading, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">About Heading (AR)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={draftContent.about.heading.ar}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        about: {
                          ...draftContent.about,
                          heading: { ...draftContent.about.heading, ar: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">CTA Headline (EN)</label>
                  <input
                    type="text"
                    value={draftContent.cta.heading.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        cta: {
                          ...draftContent.cta,
                          heading: { ...draftContent.cta.heading, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">CTA Headline (AR)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={draftContent.cta.heading.ar}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        cta: {
                          ...draftContent.cta,
                          heading: { ...draftContent.cta.heading, ar: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SERVICES */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-[#777D86]">
                Edit service details, bilingual titles, CTA labels, visibility, or upload service photos.
              </p>
              <button
                type="button"
                onClick={handleAddService}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#17191D] hover:bg-[#E51E26] rounded-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Service</span>
              </button>
            </div>

            {draftContent.services.map((svc, idx) => (
              <div
                key={svc.id}
                className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F3F5]">
                  <span className="font-mono text-xs font-bold text-[#E51E26]">
                    SERVICE {svc.number} · {svc.category.toUpperCase()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...draftContent.services];
                        next[idx] = { ...svc, published: !svc.published };
                        setDraftContent({ ...draftContent, services: next });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#D1D5DB] cursor-pointer"
                    >
                      {svc.published ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Published</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#777D86]" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftContent({
                          ...draftContent,
                          services: draftContent.services.filter((s) => s.id !== svc.id),
                        });
                      }}
                      aria-label={`Remove ${svc.title.en}`}
                      className="p-1.5 text-[#777D86] hover:text-[#E51E26] rounded border border-[#E2E6EA] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Title (EN)</label>
                    <input
                      type="text"
                      value={svc.title.en}
                      onChange={(e) => {
                        const next = [...draftContent.services];
                        next[idx] = { ...svc, title: { ...svc.title, en: e.target.value } };
                        setDraftContent({ ...draftContent, services: next });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Title (AR)</label>
                    <input
                      type="text"
                      dir="rtl"
                      value={svc.title.ar}
                      onChange={(e) => {
                        const next = [...draftContent.services];
                        next[idx] = { ...svc, title: { ...svc.title, ar: e.target.value } };
                        setDraftContent({ ...draftContent, services: next });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Description (EN)</label>
                    <textarea
                      rows={2}
                      value={svc.description.en}
                      onChange={(e) => {
                        const next = [...draftContent.services];
                        next[idx] = {
                          ...svc,
                          description: { ...svc.description, en: e.target.value },
                        };
                        setDraftContent({ ...draftContent, services: next });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">CTA Label (EN)</label>
                    <input
                      type="text"
                      value={svc.ctaLabel.en}
                      onChange={(e) => {
                        const next = [...draftContent.services];
                        next[idx] = {
                          ...svc,
                          ctaLabel: { ...svc.ctaLabel, en: e.target.value },
                        };
                        setDraftContent({ ...draftContent, services: next });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#F1F3F5]">
                  {sanitizeSafeUrl(svc.imageUrl) && (
                    <img
                      src={sanitizeSafeUrl(svc.imageUrl)}
                      alt={svc.title.en}
                      className="w-20 h-14 object-cover rounded-md border border-[#D1D5DB] shrink-0"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingId === svc.id ? 'Uploading...' : 'Upload Service Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          handleImageUpload(file, svc.id, (url, current) => ({
                            ...current,
                            services: current.services.map((s) =>
                              s.id === svc.id ? { ...s, imageUrl: url } : s,
                            ),
                          }));
                        }
                      }}
                    />
                  </label>
                  {svc.imageUrl && (
                    <span className="text-xs text-[#777D86] truncate max-w-xs">
                      Saved image: {svc.imageUrl}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: WORK SHOWCASE */}
        {activeTab === 'showcase' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-[#777D86]">
                Upload genuine Apex project photography, branding deliverables, and operational visuals.
              </p>
              <button
                type="button"
                onClick={handleAddShowcaseItem}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#17191D] hover:bg-[#E51E26] rounded-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Showcase Project</span>
              </button>
            </div>

            {draftContent.showcase.items.map((item, idx) => (
              <div
                key={item.id}
                className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={item.category}
                    onChange={(e) => {
                      const next = [...draftContent.showcase.items];
                      next[idx] = { ...item, category: e.target.value as ShowcaseCategory };
                      setDraftContent({
                        ...draftContent,
                        showcase: { ...draftContent.showcase, items: next },
                      });
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#D1D5DB]"
                  >
                    <option value="branding">Branding & Print</option>
                    <option value="web">Web & Digital</option>
                    <option value="operations">Operations</option>
                    <option value="facility">Facility & Cleaning</option>
                    <option value="media">Creative Media</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...draftContent.showcase.items];
                        next[idx] = { ...item, published: !item.published };
                        setDraftContent({
                          ...draftContent,
                          showcase: { ...draftContent.showcase, items: next },
                        });
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#D1D5DB] cursor-pointer"
                    >
                      {item.published ? 'Published' : 'Unpublished'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftContent({
                          ...draftContent,
                          showcase: {
                            ...draftContent.showcase,
                            items: draftContent.showcase.items.filter((i) => i.id !== item.id),
                          },
                        });
                      }}
                      className="p-1.5 text-[#777D86] hover:text-[#E51E26] rounded border border-[#E2E6EA] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Project Title (EN)</label>
                    <input
                      type="text"
                      value={item.title.en}
                      onChange={(e) => {
                        const next = [...draftContent.showcase.items];
                        next[idx] = { ...item, title: { ...item.title, en: e.target.value } };
                        setDraftContent({
                          ...draftContent,
                          showcase: { ...draftContent.showcase, items: next },
                        });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Project Title (AR)</label>
                    <input
                      type="text"
                      dir="rtl"
                      value={item.title.ar}
                      onChange={(e) => {
                        const next = [...draftContent.showcase.items];
                        next[idx] = { ...item, title: { ...item.title, ar: e.target.value } };
                        setDraftContent({
                          ...draftContent,
                          showcase: { ...draftContent.showcase, items: next },
                        });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Project Description (EN)</label>
                    <textarea
                      rows={2}
                      value={item.description.en}
                      onChange={(e) => {
                        const next = [...draftContent.showcase.items];
                        next[idx] = {
                          ...item,
                          description: { ...item.description, en: e.target.value },
                        };
                        setDraftContent({
                          ...draftContent,
                          showcase: { ...draftContent.showcase, items: next },
                        });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Project Description (AR)</label>
                    <textarea
                      rows={2}
                      dir="rtl"
                      value={item.description.ar}
                      onChange={(e) => {
                        const next = [...draftContent.showcase.items];
                        next[idx] = {
                          ...item,
                          description: { ...item.description, ar: e.target.value },
                        };
                        setDraftContent({
                          ...draftContent,
                          showcase: { ...draftContent.showcase, items: next },
                        });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#F1F3F5]">
                  <div className="flex flex-wrap items-center gap-3">
                    {sanitizeSafeUrl(item.imageUrl) && (
                      <img
                        src={sanitizeSafeUrl(item.imageUrl)}
                        alt={item.title.en}
                        className="w-20 h-14 object-cover rounded-md border border-[#D1D5DB] shrink-0"
                      />
                    )}
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingId === item.id ? 'Uploading...' : 'Upload Project Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            handleImageUpload(file, item.id, (url, current) => ({
                              ...current,
                              showcase: {
                                ...current.showcase,
                                items: current.showcase.items.map((it) =>
                                  it.id === item.id
                                    ? { ...it, imageUrl: url, isPlaceholderSlot: false }
                                    : it,
                                ),
                              },
                            }));
                          }
                        }}
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewShowcaseItem(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#17191D] bg-[#F1F3F5] hover:bg-[#E2E6EA] rounded-md cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Item</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: CONTACT, LOGO & SEO */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold">Brand Logo & Contact Details</h2>
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#F1F3F5]">
                {sanitizeSafeUrl(draftContent.customLogoUrl) && (
                  <img
                    src={sanitizeSafeUrl(draftContent.customLogoUrl)}
                    alt="Uploaded Apex Brand Logo Preview"
                    className="h-10 w-auto object-contain rounded border border-[#D1D5DB] p-1 bg-[#17191D]"
                  />
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#17191D] text-white hover:bg-[#E51E26] rounded-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingId === 'logo' ? 'Uploading...' : 'Upload Custom Apex Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) {
                        handleImageUpload(file, 'logo', (url, current) => ({
                          ...current,
                          customLogoUrl: url,
                        }));
                      }
                    }}
                  />
                </label>
                {draftContent.customLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setDraftContent({ ...draftContent, customLogoUrl: '' })}
                    className="text-xs font-semibold text-[#E51E26] underline cursor-pointer"
                  >
                    Reset to Default Apex Vector Logo
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Phone</label>
                  <input
                    type="text"
                    value={draftContent.contactInfo.phone}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contactInfo: { ...draftContent.contactInfo, phone: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={draftContent.contactInfo.whatsapp}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contactInfo: { ...draftContent.contactInfo, whatsapp: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email</label>
                  <input
                    type="email"
                    value={draftContent.contactInfo.email}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contactInfo: { ...draftContent.contactInfo, email: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold">Social Links & SEO Metadata</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {draftContent.socialLinks.map((social, idx) => (
                  <div key={social.id}>
                    <label className="block text-xs font-bold mb-1">{social.platform} URL</label>
                    <input
                      type="text"
                      value={social.url}
                      onChange={(e) => {
                        const next = [...draftContent.socialLinks];
                        next[idx] = { ...social, url: e.target.value };
                        setDraftContent({ ...draftContent, socialLinks: next });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                    />
                  </div>
                ))}
              </div>

              <div className="grid md:grid-cols-2 gap-4 pt-3">
                <div>
                  <label className="block text-xs font-bold mb-1">SEO Title (EN)</label>
                  <input
                    type="text"
                    value={draftContent.seo.title.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        seo: {
                          ...draftContent.seo,
                          title: { ...draftContent.seo.title, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">SEO Description (EN)</label>
                  <input
                    type="text"
                    value={draftContent.seo.description.en}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        seo: {
                          ...draftContent.seo,
                          description: { ...draftContent.seo.description, en: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#D1D5DB]"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E6EA] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold">
                    Cloudflare Pages &amp; Google Apps Script (Sheet + Gmail)
                  </h2>
                  <p className="text-xs text-[#5A606A] mt-0.5">
                    Connect all website forms directly to Google Sheets, Google Drive (CVs), and Gmail without a Node backend server.
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                    hasConfiguredStaticAdminPassword()
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {hasConfiguredStaticAdminPassword()
                    ? 'VITE_ADMIN_PASSWORD: Active from env'
                    : 'VITE_ADMIN_PASSWORD: Not set in env'}
                </span>
              </div>

              <div className="space-y-2">
                <label htmlFor="apps-script-webhook-input" className="block text-xs font-bold">
                  Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="apps-script-webhook-input"
                    type="url"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={appsScriptUrlInput}
                    onChange={(e) => {
                      setAppsScriptUrlInput(e.target.value);
                      setAppsScriptErrorMsg('');
                      setAppsScriptStatusMsg('');
                    }}
                    className="flex-1 min-w-[260px] px-3 py-2 text-sm rounded-md border border-[#D1D5DB] font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAppsScriptErrorMsg('');
                      setAppsScriptStatusMsg('');
                      if (appsScriptUrlInput.trim() && !isValidAppsScriptUrl(appsScriptUrlInput)) {
                        setAppsScriptErrorMsg(
                          'Please enter a valid HTTPS URL starting with https://script.google.com/',
                        );
                        return;
                      }
                      saveCustomAppsScriptUrl(appsScriptUrlInput);
                      setAppsScriptStatusMsg(
                        appsScriptUrlInput.trim()
                          ? 'Saved Google Apps Script URL in this browser. Forms will now post directly to your Sheet & Gmail.'
                          : 'Cleared custom browser override (using VITE_GOOGLE_APPS_SCRIPT_URL if set).',
                      );
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#17191D] hover:bg-[#E51E26] rounded-md cursor-pointer"
                  >
                    Save Script URL
                  </button>
                  <button
                    type="button"
                    disabled={appsScriptTesting}
                    onClick={async () => {
                      setAppsScriptErrorMsg('');
                      setAppsScriptStatusMsg('');
                      const targetUrl = appsScriptUrlInput.trim() || getConfiguredAppsScriptUrl();
                      if (!targetUrl) {
                        setAppsScriptErrorMsg(
                          'Enter your deployed Google Apps Script Web App URL or set VITE_GOOGLE_APPS_SCRIPT_URL in Cloudflare Pages first.',
                        );
                        return;
                      }
                      setAppsScriptTesting(true);
                      const result = await submitToAppsScript(
                        { action: 'ping', sentAt: new Date().toISOString() },
                        targetUrl,
                      );
                      setAppsScriptTesting(false);
                      if (result.delivered) {
                        setAppsScriptStatusMsg(
                          result.scriptMessage ||
                            'Connection test sent to Google Apps Script successfully.',
                        );
                      } else {
                        setAppsScriptErrorMsg(
                          result.error || 'Could not reach the Google Apps Script Web App URL.',
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#17191D] bg-[#F1F3F5] hover:bg-[#E2E6EA] border border-[#D1D5DB] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{appsScriptTesting ? 'Testing...' : 'Test Connection'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#5A606A]">
                  Set <code className="font-mono bg-[#F1F3F5] px-1 py-0.5 rounded">VITE_GOOGLE_APPS_SCRIPT_URL</code> and{' '}
                  <code className="font-mono bg-[#F1F3F5] px-1 py-0.5 rounded">VITE_ADMIN_PASSWORD</code> in Cloudflare Pages → Settings → Environment variables for global live configuration.
                </p>
              </div>

              {(appsScriptStatusMsg || appsScriptErrorMsg) && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    appsScriptErrorMsg ? 'text-[#991B1B]' : 'text-emerald-800'
                  }`}
                >
                  {appsScriptErrorMsg || appsScriptStatusMsg}
                </p>
              )}

              <div className="pt-2 border-t border-[#F1F3F5] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
                      setCopiedScriptCode(true);
                      window.setTimeout(() => setCopiedScriptCode(false), 2500);
                    } catch {
                      setShowScriptPreview(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#E51E26] hover:bg-[#c8181f] rounded-md cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedScriptCode ? 'Copied Code.gs!' : 'Copy Google Apps Script (Code.gs)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowScriptPreview((prev) => !prev)}
                  className="px-3.5 py-2 text-xs font-semibold text-[#17191D] border border-[#D1D5DB] rounded-md hover:border-[#E51E26] cursor-pointer"
                >
                  {showScriptPreview ? 'Hide Code.gs' : 'View Code.gs'}
                </button>
              </div>

              {showScriptPreview && (
                <pre className="p-3 rounded-lg bg-[#17191D] text-[#E5E7EB] text-[11px] font-mono overflow-x-auto max-h-72">
                  {GOOGLE_APPS_SCRIPT_TEMPLATE}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Admin Showcase Preview Lightbox */}
      {previewShowcaseItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewShowcaseItem.title.en}`}
          className="fixed inset-0 z-50 bg-[#17191D]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewShowcaseItem(null)}
        >
          <div
            className="bg-white rounded-xl max-w-xl w-full overflow-hidden shadow-2xl border border-[#E5E7EB]"
            onClick={(e) => e.stopPropagation()}
          >
            {sanitizeSafeUrl(previewShowcaseItem.imageUrl) ? (
              <img
                src={sanitizeSafeUrl(previewShowcaseItem.imageUrl)}
                alt={previewShowcaseItem.title.en}
                className="w-full h-64 object-cover"
              />
            ) : (
              <div className="w-full h-48 bg-[#F1F3F5] flex items-center justify-center text-xs text-[#777D86]">
                No custom image uploaded yet
              </div>
            )}
            <div className="p-6 space-y-2">
              <p className="text-xs font-semibold text-[#E51E26]">
                {previewShowcaseItem.subtitle.en}
              </p>
              <h3 className="font-display text-lg font-extrabold text-[#17191D]">
                {previewShowcaseItem.title.en}
              </h3>
              <p className="text-sm text-[#777D86]">{previewShowcaseItem.description.en}</p>
              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewShowcaseItem(null)}
                  className="px-4 py-2 text-xs font-semibold bg-[#17191D] text-white rounded-md cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for Gmail & Google Drive Actions */}
      {pendingWorkspaceAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            pendingWorkspaceAction.type === 'drive' || pendingWorkspaceAction.type === 'cv-drive'
              ? 'Confirm Google Drive Save'
              : 'Confirm Gmail Send'
          }
          className="fixed inset-0 z-50 bg-[#17191D]/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPendingWorkspaceAction(null)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-[#E5E7EB] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {pendingWorkspaceAction.type === 'drive' ||
                pendingWorkspaceAction.type === 'cv-drive' ? (
                  <HardDrive className="w-5 h-5 text-[#17191D]" aria-hidden="true" />
                ) : (
                  <Mail className="w-5 h-5 text-[#E51E26]" aria-hidden="true" />
                )}
                <h3 className="font-display text-base font-extrabold text-[#17191D]">
                  {pendingWorkspaceAction.type === 'cv-drive'
                    ? 'Upload Candidate CV to Google Drive?'
                    : pendingWorkspaceAction.type === 'drive'
                      ? pendingWorkspaceAction.dataset === 'applications'
                        ? 'Save Job Applications to Google Drive?'
                        : 'Save Inquiries to Google Drive?'
                      : pendingWorkspaceAction.dataset === 'applications'
                        ? 'Send Job Applications via Gmail?'
                        : 'Send Inquiries via Gmail?'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingWorkspaceAction(null)}
                aria-label="Close confirmation dialog"
                className="p-1 text-[#777D86] hover:text-[#17191D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const count =
                pendingWorkspaceAction.dataset === 'applications'
                  ? (pendingWorkspaceAction.applicationRecords || []).length
                  : (pendingWorkspaceAction.inquiryRecords || []).length;
              const noun =
                pendingWorkspaceAction.dataset === 'applications'
                  ? `job application record${count === 1 ? '' : 's'}`
                  : `inquiry record${count === 1 ? '' : 's'}`;
              return (
                <p className="text-sm text-[#292D33] leading-relaxed">
                  {pendingWorkspaceAction.type === 'cv-drive'
                    ? `This will upload "${pendingWorkspaceAction.previewFileName}" directly to your Google Drive.`
                    : pendingWorkspaceAction.type === 'drive'
                      ? `This will create a CSV file named "${pendingWorkspaceAction.previewFileName}" in your Google Drive containing ${count} ${noun}.`
                      : `This will send an email from your connected Gmail account to ${pendingWorkspaceAction.recipient} containing ${count} ${noun}${pendingWorkspaceAction.dataset === 'applications' && count === 1 ? ' (with CV attached if under 4 MB)' : ''}.`}
                </p>
              );
            })()}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingWorkspaceAction(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#D1D5DB] text-[#292D33] hover:bg-[#F1F3F5] rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedWorkspaceAction}
                className="px-4 py-2 text-xs font-semibold bg-[#E51E26] hover:bg-[#c8181f] text-white rounded-md cursor-pointer"
              >
                {pendingWorkspaceAction.type === 'cv-drive' ||
                pendingWorkspaceAction.type === 'drive'
                  ? 'Confirm & Save to Drive'
                  : 'Confirm & Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
