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
} from 'lucide-react';
import type {
  InquiryRecord,
  InquiryStatus,
  ServiceItem,
  ShowcaseCategory,
  ShowcaseItem,
  SiteContent,
} from '../types/cms';
import { filterInquiries, sanitizeSafeUrl } from '../lib/validation';
import { ApexLogo } from './ApexLogo';

interface AdminDashboardProps {
  initialContent: SiteContent;
  token: string;
  onTokenChange: (nextToken: string) => void;
  onContentSaved: (updated: SiteContent) => void;
  onExitAdmin: () => void;
}

type AdminTab = 'inquiries' | 'sections' | 'services' | 'showcase' | 'settings';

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
  }>({ loading: true, hasEnvPasscode: false, claimed: true });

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
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [previewShowcaseItem, setPreviewShowcaseItem] = useState<ShowcaseItem | null>(null);

  const hasUnsavedChanges = JSON.stringify(draftContent) !== savedSnapshot;

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/auth-status')
      .then((res) => res.json())
      .then((data: { hasEnvPasscode?: boolean; claimed?: boolean }) => {
        if (!cancelled) {
          setAuthStatus({
            loading: false,
            hasEnvPasscode: Boolean(data.hasEnvPasscode),
            claimed: Boolean(data.claimed),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthStatus({ loading: false, hasEnvPasscode: false, claimed: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAdminData = async (bearerToken: string) => {
    const headers = { Authorization: `Bearer ${bearerToken}` };
    const [contentRes, inqRes] = await Promise.all([
      fetch('/api/admin/content', { headers }),
      fetch('/api/admin/inquiries', { headers }),
    ]);

    if (contentRes.status === 401 || inqRes.status === 401) {
      onTokenChange('');
      return;
    }

    if (contentRes.ok) {
      const fullContent = (await contentRes.json()) as SiteContent;
      setDraftContent(fullContent);
      setSavedSnapshot(JSON.stringify(fullContent));
    }
    if (inqRes.ok) {
      const inqList = (await inqRes.json()) as InquiryRecord[];
      setInquiries(inqList);
    }
  };

  useEffect(() => {
    if (token) {
      void loadAdminData(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!previewShowcaseItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewShowcaseItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewShowcaseItem]);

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
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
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

    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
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
      const res = await fetch('/api/admin/content', {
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

      const res = await fetch('/api/admin/upload', {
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
    const res = await fetch(`/api/admin/inquiries/${id}`, {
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
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== id));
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
              onClick={() => onTokenChange('')}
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

                    <div className="flex items-center gap-2 shrink-0">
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
                      type="url"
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
    </div>
  );
};
