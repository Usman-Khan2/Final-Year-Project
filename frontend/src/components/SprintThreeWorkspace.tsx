import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Bell, Bot, ChartNoAxesCombined, Construction, Flag, Shield, Sparkles } from 'lucide-react';
import { api, uploadPrivateImage } from '../lib/api';
import type { User } from '../types';

type Project = {
  id: string;
  title: string;
  description: string;
  locationText: string;
  status: string;
  owner: { id: string; profile: { displayName: string } | null };
  contractor: { id: string; userId: string; displayName: string } | null;
  milestones: { id: string; title: string; description: string | null; dueDate: string | null; status: string }[];
  updates: { id: string; note: string; createdAt: string; author: { profile: { displayName: string } | null }; media: { storageKey: string }[]; expenses: { amount: string; description: string }[] }[];
  expenses: { id: string; amount: string; description: string; spentAt: string }[];
};
type Notice = { id: string; title: string; body: string; readAt: string | null; createdAt: string };
type Report = { id: string; reason: string; status: string; createdAt: string; propertyListing?: { title: string } | null; hostel?: { name: string } | null; contractor?: { displayName: string } | null; author?: { email: string; profile: { displayName: string } | null } };
type Activity = { counts: Record<string, number>; recentUsers: { id: string; email: string; status: string; role: { name: string }; profile: { displayName: string } | null }[] };
type AdminUser = Activity['recentUsers'][number];
type SearchItem = { id: string; title?: string; name?: string; monthlyRent?: string; location?: { city: string }; recommendation?: { score: number; reasons: string[] } };
type SearchResult = { method?: string; results?: SearchItem[]; properties?: SearchItem[]; hostels?: SearchItem[]; parsed?: Record<string, string | string[] | null>; explanation?: string; answer?: string; sources?: string[]; unavailable?: boolean };

const sections = [
  { id: 'projects', label: 'Construction', icon: Construction },
  { id: 'discovery', label: 'AI discovery', icon: Sparkles },
  { id: 'assistant', label: 'Homezy assistant', icon: Bot },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'reports', label: 'Reports', icon: Flag },
  { id: 'admin', label: 'Administration', icon: Shield },
] as const;
type Section = typeof sections[number]['id'];

function FormField({ label, value, onChange, required = false, type = 'text', wide = false }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string; wide?: boolean }) {
  return <label className={`domain-field${wide ? ' domain-field-wide' : ''}`}><span>{label}</span><input value={value} type={type} required={required} onChange={(event) => onChange(event.target.value)} /></label>;
}

function Panel({ title, detail, onSubmit, children, action, busy = false }: { title: string; detail: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; children: React.ReactNode; action: string; busy?: boolean }) {
  return <Card className="domain-form-card"><form className="domain-form" onSubmit={onSubmit}><div><span className="auth-kicker">HOMEZY SPRINT 3</span><h3>{title}</h3><p>{detail}</p></div><div className="domain-form-grid">{children}</div><Button type="submit" className="primary-action" isDisabled={busy}>{busy ? 'Working…' : action}</Button></form></Card>;
}

export function SprintThreeWorkspace({ user }: { user: User }) {
  const [section, setSection] = useState<Section>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [projectForm, setProjectForm] = useState({ title: '', description: '', locationText: '', budget: '', contractorId: '', milestones: '' });
  const [progressForm, setProgressForm] = useState({ projectId: '', milestoneId: '', note: '', expenseDescription: '', expenseAmount: '', photos: '' });
  const [discoveryForm, setDiscoveryForm] = useState({ query: '', city: '', maxBudget: '', propertyType: '', amenities: '' });
  const [question, setQuestion] = useState('');
  const [reportForm, setReportForm] = useState({ propertyListingId: '', hostelId: '', contractorId: '', reason: '' });

  const load = useCallback(async (target: Section) => {
    setError('');
    try {
      if (target === 'projects') setProjects(await api<Project[]>('/construction/projects'));
      if (target === 'notifications') setNotices((await api<{ items: Notice[] }>('/notifications')).items);
      if (target === 'reports') setReports(user.role === 'ADMIN' ? await api<Report[]>('/admin/reports') : await api<Report[]>('/reports/mine'));
      if (target === 'admin' && user.role === 'ADMIN') {
        const [summary, accounts] = await Promise.all([api<Activity>('/admin/activity'), api<AdminUser[]>('/admin/users')]);
        setActivity(summary);
        setAdminUsers(accounts);
      }
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'This workspace could not be loaded.'); }
  }, [user.role]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(section); }, 0);
    return () => window.clearTimeout(timer);
  }, [load, section]);

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api('/construction/projects', { method: 'POST', body: JSON.stringify({ title: projectForm.title, description: projectForm.description, locationText: projectForm.locationText, budget: projectForm.budget || undefined, contractorId: projectForm.contractorId || undefined, milestones: projectForm.milestones.split('\n').map((title) => title.trim()).filter(Boolean).map((title) => ({ title })) }) });
      setProjectForm({ title: '', description: '', locationText: '', budget: '', contractorId: '', milestones: '' }); await load('projects');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Project could not be created.'); } finally { setBusy(false); }
  }

  async function addProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const mediaUrls = progressForm.photos.split(',').map((url) => url.trim()).filter(Boolean);
      await api(`/construction/projects/${progressForm.projectId}/updates`, { method: 'POST', body: JSON.stringify({ milestoneId: progressForm.milestoneId || undefined, note: progressForm.note, mediaUrls, expenseDescription: progressForm.expenseDescription || undefined, expenseAmount: progressForm.expenseAmount || undefined }) });
      setProgressForm({ ...progressForm, note: '', expenseDescription: '', expenseAmount: '', photos: '' }); await load('projects');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Progress update could not be saved.'); } finally { setBusy(false); }
  }

  async function uploadProgress(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    try {
      const urls = await Promise.all(files.map((file) => uploadPrivateImage(file)));
      setProgressForm((current) => ({ ...current, photos: [...current.photos.split(',').map((value) => value.trim()).filter(Boolean), ...urls].join(', ') }));
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Photo upload failed.'); }
    event.target.value = '';
  }

  async function searchListings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const value = discoveryForm.query.trim()
        ? await api<SearchResult>('/discovery/natural-search', { method: 'POST', body: JSON.stringify({ query: discoveryForm.query }) })
        : await api<SearchResult>('/discovery/recommendations', { method: 'POST', body: JSON.stringify({ city: discoveryForm.city || undefined, maxBudget: discoveryForm.maxBudget || undefined, propertyType: discoveryForm.propertyType || undefined, amenities: discoveryForm.amenities.split(',').map((item) => item.trim()).filter(Boolean) }) });
      setResult(value);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Search failed.'); } finally { setBusy(false); }
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try { setResult(await api<SearchResult>('/assistant/ask', { method: 'POST', body: JSON.stringify({ query: question }) })); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'The assistant could not answer.'); } finally { setBusy(false); }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try { await api('/reports', { method: 'POST', body: JSON.stringify({ propertyListingId: reportForm.propertyListingId || undefined, hostelId: reportForm.hostelId || undefined, contractorId: reportForm.contractorId || undefined, reason: reportForm.reason }) }); setReportForm({ propertyListingId: '', hostelId: '', contractorId: '', reason: '' }); await load('reports'); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'The report could not be submitted.'); } finally { setBusy(false); }
  }

  async function reviewReport(report: Report, status: string) {
    setError('');
    try { await api(`/admin/reports/${report.id}`, { method: 'PATCH', body: JSON.stringify({ status, resolutionNote: status === 'RESOLVED' ? 'Reviewed by Homezy administration.' : undefined }) }); await load('reports'); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Report could not be updated.'); }
  }

  async function setUserStatus(id: string, status: string) {
    setError('');
    try { await api(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load('admin'); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Account status could not be updated.'); }
  }

  async function searchAccounts(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (userSearch.trim()) query.set('search', userSearch.trim());
    try { setAdminUsers(await api<AdminUser[]>(`/admin/users?${query.toString()}`)); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Account search failed.'); }
  }

  async function markRead(item: Notice) {
    try { await api('/notifications/read', { method: 'PATCH', body: JSON.stringify({ ids: [item.id] }) }); await load('notifications'); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Notification could not be updated.'); }
  }

  async function updateMilestone(id: string, status: string) {
    try { await api(`/construction/milestones/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load('projects'); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Milestone status could not be changed.'); }
  }

  useEffect(() => {
    const requestReport = (event: Event) => {
      const detail = (event as CustomEvent<{ kind: 'property' | 'hostel' | 'contractor'; id: string }>).detail;
      setReportForm({ propertyListingId: detail.kind === 'property' ? detail.id : '', hostelId: detail.kind === 'hostel' ? detail.id : '', contractorId: detail.kind === 'contractor' ? detail.id : '', reason: '' });
      setSection('reports');
    };
    window.addEventListener('homezy:report', requestReport);
    return () => window.removeEventListener('homezy:report', requestReport);
  }, []);

  const allowed = sections.filter((item) => item.id !== 'admin' || user.role === 'ADMIN');
  return <section className="sprint-three" aria-label="Construction, discovery, and administration workspace">
    <div className="sprint-three-header"><div><span className="auth-kicker">SPRINT 3 WORKSPACE</span><h2>Build, discover and manage</h2></div><span className="workspace-role"><ChartNoAxesCombined size={16} /> {user.roleLabel}</span></div>
    <nav className="sprint-three-tabs" aria-label="Sprint 3 sections">{allowed.map(({ id, label, icon: Icon }) => <Button key={id} variant={section === id ? 'primary' : 'secondary'} onPress={() => { setSection(id); setResult(null); }}>{<Icon size={16} />}{label}</Button>)}</nav>
    {error && <p className="status-message" role="alert">{error}</p>}

    {section === 'projects' && <>
      {user.role === 'LANDLORD' && <Panel title="Create a construction project" detail="Share a project plan with its milestones. Progress records remain user submitted and are not independently certified." onSubmit={createProject} action="Create project" busy={busy}>
        <FormField label="Project title" value={projectForm.title} required onChange={(title) => setProjectForm({ ...projectForm, title })} />
        <FormField label="Location" value={projectForm.locationText} required onChange={(locationText) => setProjectForm({ ...projectForm, locationText })} />
        <FormField label="Budget (PKR)" value={projectForm.budget} type="number" onChange={(budget) => setProjectForm({ ...projectForm, budget })} />
        <FormField label="Assigned contractor profile ID" value={projectForm.contractorId} onChange={(contractorId) => setProjectForm({ ...projectForm, contractorId })} />
        <label className="domain-field domain-field-wide"><span>Project description</span><textarea required minLength={10} value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} /></label>
        <label className="domain-field domain-field-wide"><span>Milestones, one per line</span><textarea value={projectForm.milestones} onChange={(event) => setProjectForm({ ...projectForm, milestones: event.target.value })} /></label>
      </Panel>}
      {['LANDLORD', 'CONTRACTOR'].includes(user.role) && <Panel title="Record a progress update" detail="Add a note, optional milestone, uploaded photos and an expense record." onSubmit={addProgress} action="Save progress update" busy={busy}>
        <label className="domain-field"><span>Project</span><select required value={progressForm.projectId} onChange={(event) => setProgressForm({ ...progressForm, projectId: event.target.value })}><option value="">Choose a project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label>
        <label className="domain-field"><span>Milestone</span><select value={progressForm.milestoneId} onChange={(event) => setProgressForm({ ...progressForm, milestoneId: event.target.value })}><option value="">General update</option>{projects.find((project) => project.id === progressForm.projectId)?.milestones.map((milestone) => <option key={milestone.id} value={milestone.id}>{milestone.title}</option>)}</select></label>
        <label className="domain-field domain-field-wide"><span>Progress notes</span><textarea required minLength={5} value={progressForm.note} onChange={(event) => setProgressForm({ ...progressForm, note: event.target.value })} /></label>
        <FormField label="Expense description" value={progressForm.expenseDescription} onChange={(expenseDescription) => setProgressForm({ ...progressForm, expenseDescription })} />
        <FormField label="Expense amount (PKR)" value={progressForm.expenseAmount} type="number" onChange={(expenseAmount) => setProgressForm({ ...progressForm, expenseAmount })} />
        <label className="domain-field domain-field-wide"><span>Progress photos (JPEG, PNG or WebP; up to 5 MB each)</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => void uploadProgress(event)} /><small>{progressForm.photos ? 'Uploaded photos attached' : 'Choose photos to upload'}</small></label>
      </Panel>}
      {projects.map((project) => <Card className="sprint-three-card" key={project.id}><div className="domain-card-top"><span className="domain-pill">{project.status}</span><span>{project.locationText}</span></div><h3>{project.title}</h3><p>{project.description}</p><p className="rent-record-meta">Owner: {project.owner.profile?.displayName || 'Homezy member'} · {project.contractor ? `Assigned to ${project.contractor.displayName}` : 'No contractor assigned'}</p>{project.owner.id === user.id && <label className="domain-field"><span>Project status</span><select value={project.status} onChange={(event) => void api(`/construction/projects/${project.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: event.target.value }) }).then(() => load('projects')).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Project status could not be changed.'))}><option>PLANNING</option><option>ACTIVE</option><option>PAUSED</option><option>COMPLETED</option><option>CANCELLED</option></select></label>}<div className="project-milestones">{project.milestones.map((milestone) => <div key={milestone.id}><strong>{milestone.title}</strong><span>{milestone.status.replaceAll('_', ' ')}{milestone.dueDate ? ` · due ${new Date(milestone.dueDate).toLocaleDateString()}` : ''}</span>{(project.owner.id === user.id || project.contractor?.userId === user.id) && <label className="domain-field"><span>Milestone progress</span><select value={milestone.status} onChange={(event) => void updateMilestone(milestone.id, event.target.value)}><option>PENDING</option><option>IN_PROGRESS</option><option>COMPLETED</option><option>DELAYED</option></select></label>}</div>)}</div>{project.updates.map((update) => <article className="project-update" key={update.id}><strong>{update.author.profile?.displayName || 'Homezy member'}</strong><span>{new Date(update.createdAt).toLocaleString()}</span><p>{update.note}</p>{update.media.map((media) => <img key={media.storageKey} src={`/api/v1/construction/projects/${project.id}/media/${media.storageKey}`} alt="User submitted construction progress" />)}{update.expenses.map((expense) => <small key={expense.description}>Recorded expense: PKR {expense.amount} — {expense.description}</small>)}</article>)}{!project.updates.length && <p>No progress updates have been submitted.</p>}</Card>)}
      {projects.length === 0 && <div className="domain-empty"><Construction size={24} /><strong>No construction projects to show</strong><span>Projects shared with you will appear here.</span></div>}
    </>}

    {section === 'discovery' && <><Panel title="Preferences and natural language" detail="Recommendations use transparent weighted filters. Natural language is converted into filters over current listings." onSubmit={searchListings} action="Find matching homes" busy={busy}>
      <FormField label="Describe what you are looking for" value={discoveryForm.query} onChange={(query) => setDiscoveryForm({ ...discoveryForm, query })} wide />
      <FormField label="City" value={discoveryForm.city} onChange={(city) => setDiscoveryForm({ ...discoveryForm, city })} />
      <FormField label="Maximum monthly budget (PKR)" value={discoveryForm.maxBudget} type="number" onChange={(maxBudget) => setDiscoveryForm({ ...discoveryForm, maxBudget })} />
      <FormField label="Property type" value={discoveryForm.propertyType} onChange={(propertyType) => setDiscoveryForm({ ...discoveryForm, propertyType })} />
      <FormField label="Facilities, separated by commas" value={discoveryForm.amenities} onChange={(amenities) => setDiscoveryForm({ ...discoveryForm, amenities })} />
    </Panel>{result && <Card className="sprint-three-card"><h3>Search results</h3><p>{result.explanation ?? result.method ?? 'Results from current Homezy records.'}</p>{result.parsed && <div className="domain-chips">{Object.entries(result.parsed).filter(([, value]) => value !== null && value !== '').map(([key, value]) => <span key={key}>{key}: {Array.isArray(value) ? value.join(', ') : value}</span>)}</div>}<div className="domain-grid">{[...(result.results ?? []), ...(result.properties ?? []), ...(result.hostels ?? [])].map((item) => <Card className="domain-card" key={item.id}><div className="domain-card-content"><h3>{item.title ?? item.name}</h3><p>{item.location?.city ?? 'Location not listed'}{item.monthlyRent ? ` · PKR ${item.monthlyRent} / month` : ''}</p>{item.recommendation && <><strong>{item.recommendation.score}% match</strong><div className="domain-chips">{item.recommendation.reasons.map((reason) => <span key={reason}>{reason}</span>)}</div></>}</div></Card>)}</div>{![...(result.results ?? []), ...(result.properties ?? []), ...(result.hostels ?? [])].length && <p>No matching Homezy listings are available for those preferences.</p>}</Card>}</>}

    {section === 'assistant' && <><Panel title="Ask Homezy" detail="Answers use current Homezy listings or fixed product scope details. If matching data is unavailable, the assistant says so." onSubmit={ask} action="Ask question" busy={busy}><label className="domain-field domain-field-wide"><span>Your question</span><textarea required minLength={3} value={question} onChange={(event) => setQuestion(event.target.value)} /></label></Panel>{result && <Card className="sprint-three-card"><span className={`charge-status ${result.unavailable ? '' : 'status-responded'}`}>{result.unavailable ? 'Information unavailable' : 'Homezy answer'}</span><p>{result.answer ?? 'Ask a question to get a grounded answer.'}</p>{result.sources?.length ? <div className="domain-chips">{result.sources.map((source) => <span key={source}>{source}</span>)}</div> : <small>No matching sources in current records.</small>}</Card>}</>}

    {section === 'notifications' && <div className="sprint-three-list">{notices.map((item) => <Card className="sprint-three-card notification-item" key={item.id}><div><span className={`charge-status ${item.readAt ? '' : 'status-open'}`}>{item.readAt ? 'Read' : 'New'}</span><h3>{item.title}</h3><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>{!item.readAt && <Button variant="secondary" onPress={() => void markRead(item)}>Mark as read</Button>}</Card>)}{notices.length === 0 && <div className="domain-empty"><Bell size={24} /><strong>You are all caught up</strong><span>Relevant enquiry and record updates will show here.</span></div>}</div>}

    {section === 'reports' && <>{user.role !== 'ADMIN' && <Panel title="Report a listing or contractor" detail="Give the moderation team enough information to review the content." onSubmit={submitReport} action="Submit report" busy={busy}><FormField label="Property listing ID" value={reportForm.propertyListingId} onChange={(propertyListingId) => setReportForm({ ...reportForm, propertyListingId, hostelId: '', contractorId: '' })} /><FormField label="Hostel listing ID" value={reportForm.hostelId} onChange={(hostelId) => setReportForm({ ...reportForm, hostelId, propertyListingId: '', contractorId: '' })} /><FormField label="Contractor profile ID" value={reportForm.contractorId} onChange={(contractorId) => setReportForm({ ...reportForm, contractorId, propertyListingId: '', hostelId: '' })} /><label className="domain-field domain-field-wide"><span>What is incorrect or inappropriate?</span><textarea required minLength={10} value={reportForm.reason} onChange={(event) => setReportForm({ ...reportForm, reason: event.target.value })} /></label></Panel>}{reports.map((report) => <Card className="sprint-three-card" key={report.id}><div className="domain-card-top"><span className="charge-status status-open">{report.status.replaceAll('_', ' ')}</span><small>{new Date(report.createdAt).toLocaleString()}</small></div><h3>{report.propertyListing?.title ?? report.hostel?.name ?? report.contractor?.displayName ?? 'Reported content'}</h3><p>{report.reason}</p>{report.author && <small>Reported by {report.author.profile?.displayName || report.author.email}</small>}{user.role === 'ADMIN' && report.status !== 'RESOLVED' && report.status !== 'DISMISSED' && <div className="domain-card-actions"><Button variant="secondary" onPress={() => void reviewReport(report, 'UNDER_REVIEW')}>Review</Button><Button className="primary-action" onPress={() => void reviewReport(report, 'RESOLVED')}>Resolve and restrict</Button><Button variant="secondary" onPress={() => void reviewReport(report, 'DISMISSED')}>Dismiss</Button></div>}</Card>)}{reports.length === 0 && <div className="domain-empty"><Flag size={24} /><strong>No reports to show</strong><span>Submitted reports and their status appear here.</span></div>}</>}

    {section === 'admin' && user.role === 'ADMIN' && <>{activity && <div className="admin-metric-grid">{Object.entries(activity.counts).map(([name, value]) => <Card className="admin-metric" key={name}><span>{name.replaceAll(/([A-Z])/g, ' $1')}</span><strong>{value}</strong></Card>)}</div>}<form className="domain-search" onSubmit={searchAccounts}><label className="sr-only" htmlFor="admin-account-search">Search accounts</label><input id="admin-account-search" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search accounts by name or email" /><Button type="submit" variant="secondary">Search accounts</Button></form><h3>Accounts</h3>{adminUsers.map((account) => <Card className="sprint-three-card admin-user-row" key={account.id}><div><strong>{account.profile?.displayName || account.email}</strong><span>{account.email} · {account.role.name} · {account.status}</span></div>{account.id !== user.id && <Button variant="secondary" onPress={() => void setUserStatus(account.id, account.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}>{account.status === 'ACTIVE' ? 'Suspend account' : 'Reactivate account'}</Button>}</Card>)}</>}
  </section>;
}
