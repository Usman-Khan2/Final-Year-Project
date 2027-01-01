import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Button, Card } from "@heroui/react";
import {
  BadgeCheck,
  BedDouble,
  Building2,
  Hammer,
  House,
  MailPlus,
  ReceiptText,
  Search,
} from "lucide-react";
import { api, uploadImage } from "../lib/api";
import type { User } from "../types";

type Section = "properties" | "hostels" | "rent" | "contractors" | "enquiries";
type Place = { city: string; area: string | null; addressLine: string | null };
type ImageItem = { url?: string | null; sourceUrl?: string | null; altText?: string | null };
type Property = {
  id: string;
  title: string;
  description: string;
  propertyType: string;
  monthlyRent: string;
  status: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSquareFeet: number | null;
  location: Place;
  images: ImageItem[];
  amenities: string[];
  owner: { id: string; displayName: string };
};
type Bed = { id: string; bedLabel: string; isAvailable: boolean };
type Room = { id: string; name: string; monthlyPrice: string; capacity: number; amenities: { amenity: { name: string } }[]; beds: Bed[] };
type Hostel = { id: string; managerId: string; name: string; description: string; genderPolicy: string; rules: string; location: Place; images: ImageItem[]; rooms: Room[] };
type Contractor = { id: string; isOwner: boolean; displayName: string; bio: string; yearsActive: number | null; services: { category: { name: string }; description: string; minimumPrice: string | null }[]; serviceAreas: { location: Place }[]; portfolio: { id: string; title: string; description: string | null; sourceUrl: string | null }[] };
type Agreement = { id: string; monthlyRent: string; depositAmount: string; startDate: string; tenant: { email: string; profile?: { displayName: string } | null }; landlord: { email: string; profile?: { displayName: string } | null }; charges: { id: string; amountDue: string; dueDate: string; status: string; payments: { id: string; amount: string; receivedAt: string; receiptCode: string; receipt?: { issuedAt: string } | null }[] }[]; propertyListing?: { title: string } | null; bed?: { bedLabel: string; room: { name: string; hostel: { name: string } } } | null };
type Enquiry = { id: string; subject: string; message: string; status: string; createdAt: string; senderId: string; recipientId: string; sender: { profile?: { displayName: string } | null }; recipient: { profile?: { displayName: string } | null }; propertyListing?: { title: string } | null; hostel?: { name: string } | null; contractor?: { displayName: string } | null };

const blankProperty = { title: "", description: "", propertyType: "APARTMENT", monthlyRent: "", city: "Lahore", area: "", addressLine: "", amenities: "Furnished, Wi-Fi", images: "", bedrooms: "2", bathrooms: "1", areaSquareFeet: "" };
const blankHostel = { name: "", description: "", city: "Lahore", area: "", addressLine: "", genderPolicy: "All genders", rules: "", images: "", roomName: "Shared room", monthlyPrice: "", capacity: "2", amenities: "Wi-Fi", beds: "Bed 1, Bed 2" };
const blankContractor = { displayName: "", bio: "", yearsActive: "", categoryName: "Construction", serviceDescription: "", minimumPrice: "", portfolioTitle: "", portfolioDescription: "", imageUrl: "" };

function Input({ label, value, onChange, type = "text", required = false, wide = false, min }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; wide?: boolean; min?: string }) {
  return <label className={`domain-field${wide ? " domain-field-wide" : ""}`}><span>{label}</span><input type={type} value={value} min={min} required={required} onChange={(event) => onChange(event.target.value)} /></label>;
}

function FormPanel({ title, description, children, onSubmit, action, busy }: { title: string; description: string; children: ReactNode; onSubmit: (event: FormEvent<HTMLFormElement>) => void; action: string; busy: boolean }) {
  return <Card className="domain-form-card"><form className="domain-form" onSubmit={onSubmit}><div><span className="auth-kicker">MANAGEMENT</span><h3>{title}</h3><p>{description}</p></div><div className="domain-form-grid">{children}</div><Button type="submit" className="primary-action" isDisabled={busy}>{busy ? "Saving…" : action}</Button></form></Card>;
}

function ImageUploader({ label, multiple = false, onUploaded }: { label: string; multiple?: boolean; onUploaded: (urls: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadImage(file));
      onUploaded(urls);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Image could not be uploaded.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }
  return <label className="domain-field domain-field-wide"><span>{label}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={busy} onChange={upload} />{busy && <small>Uploading…</small>}{error && <small role="alert">{error}</small>}</label>;
}

function PropertyCard({ item, owner, onEdit, onStatus, onEnquire, onReport }: { item: Property; owner: boolean; onEdit: () => void; onStatus: () => void; onEnquire: () => void; onReport: () => void }) {
  const photo = item.images[0]?.url ?? item.images[0]?.sourceUrl;
  return <Card className="domain-card"><div className="domain-photo">{photo ? <img src={photo} alt={item.images[0]?.altText || item.title} /> : <House size={31} />}</div><div className="domain-card-content"><div className="domain-card-top"><span className="domain-pill">{item.propertyType.toLowerCase().replaceAll("_", " ")}</span><strong>PKR {item.monthlyRent}<small> / month</small></strong></div><h3>{item.title}</h3><p className="domain-location">{item.location.area ? `${item.location.area}, ` : ""}{item.location.city}</p><p className="domain-card-description">{item.description}</p><div className="domain-chips">{item.bedrooms !== null && <span>{item.bedrooms} bedrooms</span>}{item.bathrooms !== null && <span>{item.bathrooms} baths</span>}{item.amenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</div><div className="domain-card-actions">{owner ? <><Button variant="secondary" onPress={onEdit}>Edit listing</Button><Button variant="secondary" onPress={onStatus}>{item.status === "ACTIVE" ? "Deactivate" : "Reactivate"}</Button></> : <><Button className="primary-action" onPress={onEnquire}>Send enquiry</Button><Button variant="secondary" onPress={onReport}>Report listing</Button></>}</div></div></Card>;
}

export function MarketplaceWorkspace({ user }: { user: User }) {
  const [section, setSection] = useState<Section>("properties");
  const [properties, setProperties] = useState<Property[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [propertyForm, setPropertyForm] = useState(blankProperty);
  const [editingProperty, setEditingProperty] = useState<string | null>(null);
  const [hostelForm, setHostelForm] = useState(blankHostel);
  const [editingHostel, setEditingHostel] = useState<Hostel | null>(null);
  const [roomHostelId, setRoomHostelId] = useState<string | null>(null);
  const [contractorForm, setContractorForm] = useState(blankContractor);
  const [search, setSearch] = useState({ city: "", budget: "", amenities: "", category: "", propertyType: "" });
  const searchRef = useRef(search);
  const [enquiryDraft, setEnquiryDraft] = useState<{ kind: "properties" | "hostels" | "contractors"; id: string; message: string } | null>(null);
  const [rentForm, setRentForm] = useState({ tenantEmail: "", propertyListingId: "", bedId: "", monthlyRent: "", depositAmount: "", startDate: "", rentDueDay: "5" });
  const [chargeForm, setChargeForm] = useState({ agreementId: "", periodStart: "", periodEnd: "", amountDue: "", dueDate: "" });
  const [paymentForm, setPaymentForm] = useState({ chargeId: "", amount: "", method: "CASH", receivedAt: "", reference: "" });

  const canLandlord = user.role === "LANDLORD";
  const canHostelManager = user.role === "HOSTEL_MANAGER";
  const canContractor = user.role === "CONTRACTOR";
  const sections: { id: Section; label: string; icon: ReactNode }[] = [
    { id: "properties", label: "Rental properties", icon: <House size={17} /> },
    { id: "hostels", label: "Hostels & rooms", icon: <BedDouble size={17} /> },
    { id: "rent", label: "Rent records", icon: <ReceiptText size={17} /> },
    { id: "contractors", label: "Contractors", icon: <Hammer size={17} /> },
    { id: "enquiries", label: "Enquiries", icon: <MailPlus size={17} /> },
  ];

  useEffect(() => { searchRef.current = search; }, [search]);

  const load = useCallback(async (next: Section = section) => {
    const filters = searchRef.current;
    await Promise.resolve();
    setBusy(true);
    setMessage("");
    try {
      if (next === "properties") {
        const query = new URLSearchParams();
        if (filters.city) query.set("city", filters.city);
        if (filters.budget) query.set("maxRent", filters.budget);
        if (filters.amenities) query.set("amenities", filters.amenities);
        if (filters.propertyType) query.set("propertyType", filters.propertyType);
        setProperties(await api<Property[]>(`/properties?${query.toString()}`));
      }
      if (next === "hostels") {
        const query = new URLSearchParams();
        if (filters.city) query.set("city", filters.city);
        if (filters.budget) query.set("maxPrice", filters.budget);
        if (filters.amenities) query.set("amenities", filters.amenities);
        query.set("availableOnly", canHostelManager ? "false" : "true");
        setHostels(await api<Hostel[]>(`/hostels?${query.toString()}`));
      }
      if (next === "contractors") {
        const query = new URLSearchParams();
        if (filters.category) query.set("category", filters.category);
        if (filters.city) query.set("city", filters.city);
        setContractors(await api<Contractor[]>(`/contractors?${query.toString()}`));
      }
      if (next === "rent") setAgreements(await api<Agreement[]>("/rent/agreements"));
      if (next === "enquiries") setEnquiries(await api<Enquiry[]>("/enquiries"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This section could not be loaded.");
    } finally {
      setBusy(false);
    }
  }, [canHostelManager, section]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(section), 0);
    return () => window.clearTimeout(timer);
  }, [load, section]);

  function propertyValue(key: keyof typeof blankProperty, value: string) { setPropertyForm((current) => ({ ...current, [key]: value })); }
  function hostelValue(key: keyof typeof blankHostel, value: string) { setHostelForm((current) => ({ ...current, [key]: value })); }
  function contractorValue(key: keyof typeof blankContractor, value: string) { setContractorForm((current) => ({ ...current, [key]: value })); }

  async function saveProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const payload = { title: propertyForm.title, description: propertyForm.description, propertyType: propertyForm.propertyType, monthlyRent: propertyForm.monthlyRent, location: { city: propertyForm.city, area: propertyForm.area, addressLine: propertyForm.addressLine }, amenities: propertyForm.amenities.split(",").map((value) => value.trim()).filter(Boolean), images: propertyForm.images.split(",").map((value) => value.trim()).filter(Boolean), bedrooms: propertyForm.bedrooms ? Number(propertyForm.bedrooms) : undefined, bathrooms: propertyForm.bathrooms ? Number(propertyForm.bathrooms) : undefined, areaSquareFeet: propertyForm.areaSquareFeet ? Number(propertyForm.areaSquareFeet) : undefined };
      await api(editingProperty ? `/properties/${editingProperty}` : "/properties", { method: editingProperty ? "PUT" : "POST", body: JSON.stringify(payload) });
      setPropertyForm(blankProperty); setEditingProperty(null); setMessage("Property listing saved."); await load("properties");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Property listing could not be saved."); } finally { setBusy(false); }
  }

  async function setPropertyStatus(item: Property) {
    try { await api(`/properties/${item.id}/status`, { method: "PATCH", body: JSON.stringify({ active: item.status !== "ACTIVE" }) }); await load("properties"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Listing status could not be updated."); }
  }

  async function saveHostel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const bedLabels = hostelForm.beds.split(",").map((value) => value.trim()).filter(Boolean);
    const rooms = editingHostel ? editingHostel.rooms.map((room, index) => ({ id: room.id, name: index === 0 ? hostelForm.roomName : room.name, monthlyPrice: index === 0 ? hostelForm.monthlyPrice : room.monthlyPrice, capacity: index === 0 ? Number(hostelForm.capacity) : room.capacity, amenities: index === 0 ? hostelForm.amenities.split(",").map((value) => value.trim()).filter(Boolean) : room.amenities.map(({ amenity }) => amenity.name), beds: index === 0 ? bedLabels : room.beds.map((bed) => bed.bedLabel) })) : [{ name: hostelForm.roomName, monthlyPrice: hostelForm.monthlyPrice, capacity: Number(hostelForm.capacity), amenities: hostelForm.amenities.split(",").map((value) => value.trim()).filter(Boolean), beds: bedLabels }];
    const payload = { name: hostelForm.name, description: hostelForm.description, location: { city: hostelForm.city, area: hostelForm.area, addressLine: hostelForm.addressLine }, genderPolicy: hostelForm.genderPolicy, rules: hostelForm.rules, images: hostelForm.images.split(",").map((value) => value.trim()).filter(Boolean), rooms };
    try { await api(editingHostel ? `/hostels/${editingHostel.id}` : "/hostels", { method: editingHostel ? "PUT" : "POST", body: JSON.stringify(payload) }); setHostelForm(blankHostel); setEditingHostel(null); setMessage("Hostel and room availability saved."); await load("hostels"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Hostel could not be saved."); } finally { setBusy(false); }
  }

  async function addRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!roomHostelId) return;
    setBusy(true);
    try {
      await api(`/hostels/${roomHostelId}/rooms`, { method: "POST", body: JSON.stringify({ name: hostelForm.roomName, monthlyPrice: hostelForm.monthlyPrice, capacity: Number(hostelForm.capacity), amenities: hostelForm.amenities.split(",").map((value) => value.trim()).filter(Boolean), beds: hostelForm.beds.split(",").map((value) => value.trim()).filter(Boolean) }) });
      setRoomHostelId(null); setMessage("Room and beds added to the hostel."); await load("hostels");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Room could not be added."); } finally { setBusy(false); }
  }

  function editHostel(hostel: Hostel) {
    const room = hostel.rooms[0];
    setEditingHostel(hostel);
    setHostelForm({ name: hostel.name, description: hostel.description, city: hostel.location.city, area: hostel.location.area ?? "", addressLine: hostel.location.addressLine ?? "", genderPolicy: hostel.genderPolicy, rules: hostel.rules, images: hostel.images.map((image) => image.sourceUrl).filter(Boolean).join(","), roomName: room?.name ?? "Shared room", monthlyPrice: room?.monthlyPrice ?? "", capacity: String(room?.capacity ?? 1), amenities: room?.amenities.map(({ amenity }) => amenity.name).join(", ") ?? "", beds: room?.beds.map((bed) => bed.bedLabel).join(", ") ?? "" });
  }

  async function saveContractor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const portfolio = contractorForm.portfolioTitle && contractorForm.imageUrl ? [{ title: contractorForm.portfolioTitle, description: contractorForm.portfolioDescription, imageUrl: contractorForm.imageUrl }] : [];
      await api("/contractors/me", { method: "PUT", body: JSON.stringify({ displayName: contractorForm.displayName, bio: contractorForm.bio, yearsActive: contractorForm.yearsActive ? Number(contractorForm.yearsActive) : undefined, services: [{ categoryName: contractorForm.categoryName, description: contractorForm.serviceDescription, minimumPrice: contractorForm.minimumPrice || undefined }], portfolio }) });
      setMessage("Contractor profile and services saved."); await load("contractors");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Contractor profile could not be saved."); } finally { setBusy(false); }
  }

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!enquiryDraft) return; setBusy(true);
    try { await api(`/${enquiryDraft.kind}/${enquiryDraft.id}/enquiries`, { method: "POST", body: JSON.stringify({ message: enquiryDraft.message }) }); setEnquiryDraft(null); setMessage("Your enquiry was sent."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Enquiry could not be sent."); } finally { setBusy(false); }
  }

  async function saveAgreement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    try { const result = await api<{ id: string }>("/rent/agreements", { method: "POST", body: JSON.stringify({ tenantEmail: rentForm.tenantEmail, propertyListingId: rentForm.propertyListingId || undefined, bedId: rentForm.bedId || undefined, monthlyRent: rentForm.monthlyRent, depositAmount: rentForm.depositAmount, startDate: new Date(rentForm.startDate).toISOString(), rentDueDay: Number(rentForm.rentDueDay) }) }); setRentForm({ ...rentForm, tenantEmail: "", propertyListingId: "", bedId: "" }); setChargeForm((current) => ({ ...current, agreementId: result.id, amountDue: rentForm.monthlyRent })); setMessage(`Rent record created. Agreement ID: ${result.id}`); await load("rent"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Rent record could not be saved."); } finally { setBusy(false); }
  }

  async function saveCharge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    try { const result = await api<{ id: string }>("/rent/charges", { method: "POST", body: JSON.stringify({ ...chargeForm, periodStart: new Date(chargeForm.periodStart).toISOString(), periodEnd: new Date(chargeForm.periodEnd).toISOString(), dueDate: new Date(chargeForm.dueDate).toISOString() }) }); setPaymentForm((current) => ({ ...current, chargeId: result.id, amount: chargeForm.amountDue })); setMessage(`Rent charge created. Charge ID: ${result.id}`); await load("rent"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Rent charge could not be saved."); } finally { setBusy(false); }
  }

  async function savePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    try { const result = await api<{ receipt: { receiptCode: string } }>("/rent/payments", { method: "POST", body: JSON.stringify({ ...paymentForm, receivedAt: new Date(paymentForm.receivedAt).toISOString() }) }); setMessage(`Recorded payment. Receipt ${result.receipt.receiptCode} is ready.`); await load("rent"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Payment record could not be saved."); } finally { setBusy(false); }
  }

  async function updateBed(bed: Bed) {
    try { await api(`/hostel-beds/${bed.id}/availability`, { method: "PATCH", body: JSON.stringify({ available: !bed.isAvailable }) }); await load("hostels"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Availability could not be updated."); }
  }

  async function respondToEnquiry(item: Enquiry) {
    try { await api(`/enquiries/${item.id}/status`, { method: "PATCH", body: JSON.stringify({ status: item.status === "OPEN" ? "RESPONDED" : "CLOSED" }) }); await load("enquiries"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Enquiry status could not be updated."); }
  }

  function editProperty(item: Property) {
    setEditingProperty(item.id);
    setPropertyForm({ title: item.title, description: item.description, propertyType: item.propertyType, monthlyRent: item.monthlyRent, city: item.location.city, area: item.location.area ?? "", addressLine: item.location.addressLine ?? "", amenities: item.amenities.join(", "), images: item.images.map((image) => image.url).filter(Boolean).join(", "), bedrooms: item.bedrooms?.toString() ?? "", bathrooms: item.bathrooms?.toString() ?? "", areaSquareFeet: item.areaSquareFeet?.toString() ?? "" });
  }

  return <section className="marketplace-workspace" aria-label="Property and service workspace"><div className="marketplace-heading"><div><span className="auth-kicker">HOMEZY SERVICES</span><h2>Find and manage property services</h2><p>Browse current listings and keep your property records together.</p></div><span className="workspace-role"><BadgeCheck size={16} /> {user.roleLabel}</span></div><div className="marketplace-tabs" role="tablist" aria-label="Homezy services">{sections.map((item) => <button key={item.id} type="button" role="tab" aria-selected={section === item.id} className={section === item.id ? "marketplace-tab active" : "marketplace-tab"} onClick={() => setSection(item.id)}>{item.icon}{item.label}</button>)}</div>{message && <p className="domain-message" role="status">{message}</p>}

    {(section === "properties" || section === "hostels" || section === "contractors") && <Card className="domain-search"><Search size={18} /><Input label="City" value={search.city} onChange={(value) => setSearch((current) => ({ ...current, city: value }))} /><Input label={section === "hostels" ? "Maximum monthly price" : "Maximum monthly rent"} value={search.budget} onChange={(value) => setSearch((current) => ({ ...current, budget: value }))} type="number" min="0" /><Input label={section === "contractors" ? "Service category" : "Facilities, separated by commas"} value={section === "contractors" ? search.category : search.amenities} onChange={(value) => setSearch((current) => section === "contractors" ? ({ ...current, category: value }) : ({ ...current, amenities: value }))} /><>{section === "properties" && <label className="domain-field"><span>Property type</span><select value={search.propertyType} onChange={(event) => setSearch((current) => ({ ...current, propertyType: event.target.value }))}><option value="">Any type</option><option value="HOUSE">House</option><option value="APARTMENT">Apartment</option><option value="PORTION">Portion</option><option value="ROOM">Room</option><option value="COMMERCIAL">Commercial</option></select></label>}</><Button variant="secondary" onPress={() => void load(section)}>Search</Button></Card>}

    {section === "properties" && <><div className="domain-section-title"><div><span className="auth-kicker">RENTAL DISCOVERY</span><h2>Rental properties</h2></div><span>{properties.length} available</span></div>{canLandlord && <FormPanel title={editingProperty ? "Edit property listing" : "Create a property listing"} description="Add the rental details, facilities and photo links you want to share." onSubmit={saveProperty} action={editingProperty ? "Save listing" : "Publish listing"} busy={busy}><Input label="Listing title" value={propertyForm.title} onChange={(value) => propertyValue("title", value)} required /><label className="domain-field"><span>Property type</span><select value={propertyForm.propertyType} onChange={(event) => propertyValue("propertyType", event.target.value)}><option value="HOUSE">House</option><option value="APARTMENT">Apartment</option><option value="PORTION">Portion</option><option value="ROOM">Room</option><option value="COMMERCIAL">Commercial</option></select></label><Input label="Monthly rent (PKR)" type="number" min="1" value={propertyForm.monthlyRent} onChange={(value) => propertyValue("monthlyRent", value)} required /><Input label="City" value={propertyForm.city} onChange={(value) => propertyValue("city", value)} required /><Input label="Area" value={propertyForm.area} onChange={(value) => propertyValue("area", value)} /><Input label="Address" value={propertyForm.addressLine} onChange={(value) => propertyValue("addressLine", value)} /><Input label="Bedrooms" type="number" min="0" value={propertyForm.bedrooms} onChange={(value) => propertyValue("bedrooms", value)} /><Input label="Bathrooms" type="number" min="0" value={propertyForm.bathrooms} onChange={(value) => propertyValue("bathrooms", value)} /><Input label="Area (sq ft)" type="number" min="1" value={propertyForm.areaSquareFeet} onChange={(value) => propertyValue("areaSquareFeet", value)} /><Input label="Facilities, separated by commas" value={propertyForm.amenities} onChange={(value) => propertyValue("amenities", value)} wide /><Input label="Photo URLs, separated by commas (HTTPS)" value={propertyForm.images} onChange={(value) => propertyValue("images", value)} wide /><ImageUploader label="Upload property photos (JPEG, PNG or WebP, up to 5 MB each)" multiple onUploaded={(urls) => propertyValue("images", [...propertyForm.images.split(",").map((value) => value.trim()).filter(Boolean), ...urls].join(", "))} /><label className="domain-field domain-field-wide"><span>Description</span><textarea value={propertyForm.description} onChange={(event) => propertyValue("description", event.target.value)} required minLength={20} rows={4} /></label></FormPanel>}{enquiryDraft?.kind === "properties" && <FormPanel title="Send an enquiry" description="Your message will be sent to the listing owner." onSubmit={submitEnquiry} action="Send enquiry" busy={busy}><label className="domain-field domain-field-wide"><span>Message</span><textarea value={enquiryDraft.message} onChange={(event) => setEnquiryDraft({ ...enquiryDraft, message: event.target.value })} minLength={10} required rows={4} /></label></FormPanel>}<div className="domain-grid">{properties.map((item) => <PropertyCard key={item.id} item={item} owner={canLandlord && item.owner.id === user.id} onEdit={() => editProperty(item)} onStatus={() => void setPropertyStatus(item)} onEnquire={() => setEnquiryDraft({ kind: "properties", id: item.id, message: "Hello, I would like to know more about this rental listing." })} onReport={() => window.dispatchEvent(new CustomEvent("homezy:report", { detail: { kind: "property", id: item.id } }))} />)}</div>{properties.length === 0 && <div className="domain-empty"><House size={25} /><strong>No matching properties yet</strong><span>Try a different city, budget or facility.</span></div>}</>}

    {section === "hostels" && <><div className="domain-section-title"><div><span className="auth-kicker">HOSTEL DISCOVERY</span><h2>Hostels, rooms and beds</h2></div><span>{hostels.length} available</span></div>{canHostelManager && <FormPanel title={editingHostel ? "Edit hostel and room listing" : "Create hostel and room listing"} description="Share the hostel, room facilities and current bed availability." onSubmit={saveHostel} action={editingHostel ? "Save hostel" : "Publish hostel"} busy={busy}><Input label="Hostel name" value={hostelForm.name} onChange={(value) => hostelValue("name", value)} required /><Input label="City" value={hostelForm.city} onChange={(value) => hostelValue("city", value)} required /><Input label="Area" value={hostelForm.area} onChange={(value) => hostelValue("area", value)} /><Input label="Address" value={hostelForm.addressLine} onChange={(value) => hostelValue("addressLine", value)} /><Input label="Gender policy" value={hostelForm.genderPolicy} onChange={(value) => hostelValue("genderPolicy", value)} required /><Input label="Room name" value={hostelForm.roomName} onChange={(value) => hostelValue("roomName", value)} required /><Input label="Monthly room price (PKR)" type="number" min="1" value={hostelForm.monthlyPrice} onChange={(value) => hostelValue("monthlyPrice", value)} required /><Input label="Room capacity" type="number" min="1" value={hostelForm.capacity} onChange={(value) => hostelValue("capacity", value)} required /><Input label="Bed labels, separated by commas" value={hostelForm.beds} onChange={(value) => hostelValue("beds", value)} required /><Input label="Facilities, separated by commas" value={hostelForm.amenities} onChange={(value) => hostelValue("amenities", value)} /><Input label="Photo URLs, separated by commas (HTTPS)" value={hostelForm.images} onChange={(value) => hostelValue("images", value)} wide /><ImageUploader label="Upload hostel photos (JPEG, PNG or WebP, up to 5 MB each)" multiple onUploaded={(urls) => hostelValue("images", [...hostelForm.images.split(",").map((value) => value.trim()).filter(Boolean), ...urls].join(", "))} /><label className="domain-field domain-field-wide"><span>Hostel description</span><textarea value={hostelForm.description} onChange={(event) => hostelValue("description", event.target.value)} minLength={20} required rows={3} /></label><label className="domain-field domain-field-wide"><span>Hostel rules</span><textarea value={hostelForm.rules} onChange={(event) => hostelValue("rules", event.target.value)} minLength={10} required rows={2} /></label></FormPanel>}{roomHostelId && <FormPanel title="Add a room" description="Add another room, facilities and current bed labels." onSubmit={addRoom} action="Add room" busy={busy}><Input label="Room name" value={hostelForm.roomName} onChange={(value) => hostelValue("roomName", value)} required /><Input label="Monthly room price (PKR)" type="number" min="1" value={hostelForm.monthlyPrice} onChange={(value) => hostelValue("monthlyPrice", value)} required /><Input label="Room capacity" type="number" min="1" value={hostelForm.capacity} onChange={(value) => hostelValue("capacity", value)} required /><Input label="Bed labels, separated by commas" value={hostelForm.beds} onChange={(value) => hostelValue("beds", value)} required /><Input label="Facilities, separated by commas" value={hostelForm.amenities} onChange={(value) => hostelValue("amenities", value)} /></FormPanel>}{enquiryDraft?.kind === "hostels" && <FormPanel title="Send an enquiry" description="Your message will be sent to the hostel manager." onSubmit={submitEnquiry} action="Send enquiry" busy={busy}><label className="domain-field domain-field-wide"><span>Message</span><textarea value={enquiryDraft.message} onChange={(event) => setEnquiryDraft({ ...enquiryDraft, message: event.target.value })} minLength={10} required rows={4} /></label></FormPanel>}<div className="domain-grid">{hostels.map((hostel) => <Card className="domain-card hostel-card" key={hostel.id}><div className="domain-photo">{hostel.images[0]?.sourceUrl ? <img src={hostel.images[0].sourceUrl} alt={hostel.name} /> : <Building2 size={31} />}</div><div className="domain-card-content"><div className="domain-card-top"><span className="domain-pill">{hostel.genderPolicy}</span><span>{hostel.location.area ? `${hostel.location.area}, ` : ""}{hostel.location.city}</span></div><h3>{hostel.name}</h3><p className="domain-card-description">{hostel.description}</p>{canHostelManager && hostel.managerId === user.id && <div className="domain-card-actions"><Button variant="secondary" onPress={() => editHostel(hostel)}>Edit hostel and rooms</Button><Button variant="secondary" onPress={() => { setHostelForm(blankHostel); setRoomHostelId(hostel.id); }}>Add room</Button></div>}<div className="hostel-rooms">{hostel.rooms.map((room) => <div className="hostel-room" key={room.id}><strong>{room.name}</strong><span>PKR {room.monthlyPrice} / month · {room.capacity} person capacity</span><div className="domain-chips">{room.amenities.map(({ amenity }) => <span key={amenity.name}>{amenity.name}</span>)}</div><div className="domain-bed-list">{room.beds.map((bed) => <span key={bed.id} className={bed.isAvailable ? "bed-available" : "bed-unavailable"}>{bed.bedLabel}{canHostelManager && hostel.managerId === user.id && <button type="button" onClick={() => void updateBed(bed)}>{bed.isAvailable ? "Mark taken" : "Mark available"}</button>}</span>)}</div></div>)}</div>{!(canHostelManager && hostel.managerId === user.id) && <Button className="primary-action" onPress={() => setEnquiryDraft({ kind: "hostels", id: hostel.id, message: "Hello, I would like to ask about current room and bed availability." })}>Ask about availability</Button>}<Button variant="secondary" onPress={() => window.dispatchEvent(new CustomEvent("homezy:report", { detail: { kind: "hostel", id: hostel.id } }))}>Report hostel</Button></div></Card>)}</div>{hostels.length === 0 && <div className="domain-empty"><BedDouble size={25} /><strong>No matching hostel options yet</strong><span>Try a different budget, city or facility.</span></div>}</>}

    {section === "rent" && <><div className="domain-section-title"><div><span className="auth-kicker">RENT MANAGEMENT</span><h2>Rent records and receipts</h2></div></div>{canLandlord && <><FormPanel title="Record a tenancy" description="Link an existing tenant to a property or hostel bed and save the agreed amounts." onSubmit={saveAgreement} action="Save rent record" busy={busy}><Input label="Tenant account email" type="email" value={rentForm.tenantEmail} onChange={(value) => setRentForm({ ...rentForm, tenantEmail: value })} required /><Input label="Property listing ID (leave blank for a hostel bed)" value={rentForm.propertyListingId} onChange={(value) => setRentForm({ ...rentForm, propertyListingId: value, bedId: "" })} /><Input label="Hostel bed ID (leave blank for a property)" value={rentForm.bedId} onChange={(value) => setRentForm({ ...rentForm, bedId: value, propertyListingId: "" })} /><Input label="Monthly rent (PKR)" type="number" min="1" value={rentForm.monthlyRent} onChange={(value) => setRentForm({ ...rentForm, monthlyRent: value })} required /><Input label="Security deposit (PKR)" type="number" min="0" value={rentForm.depositAmount} onChange={(value) => setRentForm({ ...rentForm, depositAmount: value })} required /><Input label="Start date" type="date" value={rentForm.startDate} onChange={(value) => setRentForm({ ...rentForm, startDate: value })} required /><Input label="Rent due day (1–28)" type="number" min="1" value={rentForm.rentDueDay} onChange={(value) => setRentForm({ ...rentForm, rentDueDay: value })} required /></FormPanel><FormPanel title="Add rent charge" description="Create a rent charge for a saved tenancy." onSubmit={saveCharge} action="Create charge" busy={busy}><Input label="Agreement ID" value={chargeForm.agreementId} onChange={(value) => setChargeForm({ ...chargeForm, agreementId: value })} required /><Input label="Amount due (PKR)" type="number" min="1" value={chargeForm.amountDue} onChange={(value) => setChargeForm({ ...chargeForm, amountDue: value })} required /><Input label="Period starts" type="date" value={chargeForm.periodStart} onChange={(value) => setChargeForm({ ...chargeForm, periodStart: value })} required /><Input label="Period ends" type="date" value={chargeForm.periodEnd} onChange={(value) => setChargeForm({ ...chargeForm, periodEnd: value })} required /><Input label="Due date" type="date" value={chargeForm.dueDate} onChange={(value) => setChargeForm({ ...chargeForm, dueDate: value })} required /></FormPanel><FormPanel title="Record rent payment" description="Record a payment made outside Homezy and issue a linked receipt." onSubmit={savePayment} action="Record payment" busy={busy}><Input label="Rent charge ID" value={paymentForm.chargeId} onChange={(value) => setPaymentForm({ ...paymentForm, chargeId: value })} required /><Input label="Amount received (PKR)" type="number" min="0.01" value={paymentForm.amount} onChange={(value) => setPaymentForm({ ...paymentForm, amount: value })} required /><label className="domain-field"><span>Recorded method</span><select value={paymentForm.method} onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}><option value="CASH">Cash</option><option value="BANK_TRANSFER_RECORDED">Bank transfer (record only)</option><option value="OTHER_RECORDED">Other (record only)</option></select></label><Input label="Received at" type="datetime-local" value={paymentForm.receivedAt} onChange={(value) => setPaymentForm({ ...paymentForm, receivedAt: value })} required /><Input label="Reference (optional)" value={paymentForm.reference} onChange={(value) => setPaymentForm({ ...paymentForm, reference: value })} /></FormPanel></>}{agreements.length === 0 && <div className="domain-empty"><ReceiptText size={25} /><strong>No rent records to show</strong><span>Rent records shared with you will appear here.</span></div>}{agreements.map((agreement) => <Card className="rent-record-card" key={agreement.id}><div className="rent-record-heading"><div><span className="domain-pill">{agreement.propertyListing ? "Rental property" : "Hostel bed"}</span><h3>{agreement.propertyListing?.title ?? `${agreement.bed?.room.hostel.name ?? "Hostel"} · ${agreement.bed?.room.name ?? "Room"} · ${agreement.bed?.bedLabel ?? "Bed"}`}</h3><p>{user.role === "TENANT" ? `Managed by ${agreement.landlord.profile?.displayName ?? agreement.landlord.email}` : `Tenant: ${agreement.tenant.profile?.displayName || agreement.tenant.email}`}</p></div><strong>PKR {agreement.monthlyRent}<small> / month</small></strong></div><p className="rent-record-meta">Deposit: PKR {agreement.depositAmount} · Started {new Date(agreement.startDate).toLocaleDateString()}</p>{agreement.charges.map((charge) => <div className="rent-charge" key={charge.id}><div><strong>PKR {charge.amountDue}</strong><span>Due {new Date(charge.dueDate).toLocaleDateString()}</span><span className={`charge-status status-${charge.status.toLowerCase()}`}>{charge.status.replaceAll("_", " ")}</span></div>{charge.payments.map((payment) => <div className="rent-payment" key={payment.id}><span>PKR {payment.amount} recorded {new Date(payment.receivedAt).toLocaleDateString()}</span><strong><ReceiptText size={15} /> Receipt {payment.receiptCode}</strong></div>)}</div>)}</Card>)}</>}

    {section === "contractors" && <><div className="domain-section-title"><div><span className="auth-kicker">SERVICE DISCOVERY</span><h2>Contractor profiles</h2></div><span>{contractors.length} profiles</span></div>{canContractor && <FormPanel title="Maintain your contractor profile" description="Describe your services and add an optional work sample link." onSubmit={saveContractor} action="Save contractor profile" busy={busy}><Input label="Public display name" value={contractorForm.displayName} onChange={(value) => contractorValue("displayName", value)} required /><Input label="Years active" type="number" min="0" value={contractorForm.yearsActive} onChange={(value) => contractorValue("yearsActive", value)} /><Input label="Service category" value={contractorForm.categoryName} onChange={(value) => contractorValue("categoryName", value)} required /><Input label="Minimum service price (PKR)" type="number" min="0" value={contractorForm.minimumPrice} onChange={(value) => contractorValue("minimumPrice", value)} /><label className="domain-field domain-field-wide"><span>Profile introduction</span><textarea value={contractorForm.bio} onChange={(event) => contractorValue("bio", event.target.value)} minLength={20} required rows={3} /></label><label className="domain-field domain-field-wide"><span>Service details</span><textarea value={contractorForm.serviceDescription} onChange={(event) => contractorValue("serviceDescription", event.target.value)} minLength={10} required rows={3} /></label><Input label="Portfolio item title" value={contractorForm.portfolioTitle} onChange={(value) => contractorValue("portfolioTitle", value)} /><Input label="Portfolio image URL (HTTPS)" value={contractorForm.imageUrl} onChange={(value) => contractorValue("imageUrl", value)} /><ImageUploader label="Upload portfolio photo (JPEG, PNG or WebP, up to 5 MB)" onUploaded={(urls) => contractorValue("imageUrl", urls[0] ?? "")} /></FormPanel>}{enquiryDraft?.kind === "contractors" && <FormPanel title="Contact this contractor" description="Describe the service you are looking for." onSubmit={submitEnquiry} action="Send enquiry" busy={busy}><label className="domain-field domain-field-wide"><span>Message</span><textarea value={enquiryDraft.message} onChange={(event) => setEnquiryDraft({ ...enquiryDraft, message: event.target.value })} minLength={10} required rows={4} /></label></FormPanel>}<div className="domain-grid">{contractors.map((contractor) => <Card className="domain-card contractor-card" key={contractor.id}><div className="contractor-avatar">{contractor.displayName.slice(0, 1).toUpperCase()}</div><div className="domain-card-content"><div className="domain-card-top"><span className="domain-pill">{contractor.yearsActive === null ? "Experience not listed" : `${contractor.yearsActive} years active`}</span></div><h3>{contractor.displayName}</h3><p className="domain-card-description">{contractor.bio}</p><div className="contractor-services">{contractor.services.map((service) => <div key={service.category.name}><strong>{service.category.name}</strong><span>{service.description}</span>{service.minimumPrice && <small>From PKR {service.minimumPrice}</small>}</div>)}</div>{contractor.portfolio.map((item) => <div className="portfolio-item" key={item.id}>{item.sourceUrl && <img src={item.sourceUrl} alt={item.title} />}<div><strong>{item.title}</strong><span>{item.description}</span></div></div>)}<div className="domain-card-actions">{contractor.isOwner ? <span>Your public contractor profile</span> : <Button className="primary-action" onPress={() => setEnquiryDraft({ kind: "contractors", id: contractor.id, message: "Hello, I would like to enquire about your services." })}>Contact contractor</Button>} {!contractor.isOwner && <Button variant="secondary" onPress={() => window.dispatchEvent(new CustomEvent("homezy:report", { detail: { kind: "contractor", id: contractor.id } }))}>Report contractor</Button>}</div></div></Card>)}</div>{contractors.length === 0 && <div className="domain-empty"><Hammer size={25} /><strong>No contractor profiles yet</strong><span>Try another service or city.</span></div>}</>}

    {section === "enquiries" && <><div className="domain-section-title"><div><span className="auth-kicker">MESSAGES</span><h2>Your enquiries</h2></div><span>{enquiries.length} conversations</span></div>{enquiries.map((item) => <Card className="enquiry-card" key={item.id}><div><span className={`charge-status status-${item.status.toLowerCase()}`}>{item.status}</span><h3>{item.subject}</h3><p>{item.propertyListing?.title ?? item.hostel?.name ?? item.contractor?.displayName}</p><p className="domain-card-description">{item.message}</p><span className="rent-record-meta">{item.senderId === user.id ? "Sent" : `From ${item.sender.profile?.displayName ?? "Homezy user"}`} · {new Date(item.createdAt).toLocaleString()}</span></div>{item.recipientId === user.id && item.status !== "CLOSED" && <Button variant="secondary" onPress={() => void respondToEnquiry(item)}>{item.status === "OPEN" ? "Mark responded" : "Close enquiry"}</Button>}</Card>)}{enquiries.length === 0 && <div className="domain-empty"><MailPlus size={25} /><strong>No enquiries yet</strong><span>Enquiries you send or receive appear here.</span></div>}</>}
  </section>;
}
