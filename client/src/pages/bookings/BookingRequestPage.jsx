import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { propertiesApi } from "../../api/propertiesApi.js";
import { bookingsApi } from "../../api/platformApi.js";
import { useToast } from "../../context/ToastContext.jsx";
import {
  Button,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageTitle,
  Select,
  Textarea,
} from "../../components/ui.jsx";
import { errorMessage, formatCurrency } from "../../lib/utils.js";

export default function BookingRequestPage() {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [property, setProperty] = useState(null);
  const [form, setForm] = useState({
    floorId: "",
    roomId: "",
    bedId: "",
    startDate: "",
    endDate: "",
    note: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    propertiesApi
      .get(propertyId)
      .then(({ data }) => setProperty(data.data.property))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [propertyId]);
  const floors = property?.floors || [];
  const rooms = property?.rooms || [];
  const beds = property?.beds || [];
  const selectedFloorRooms = useMemo(
    () =>
      rooms.filter((room) => room.floorId === form.floorId && room.isActive),
    [rooms, form.floorId],
  );
  const selectedRoomBeds = useMemo(
    () =>
      beds.filter(
        (bed) =>
          bed.roomId === form.roomId &&
          bed.isActive &&
          bed.status !== "maintenance",
      ),
    [beds, form.roomId],
  );
  const update = (key, value) =>
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "floorId" && { roomId: "", bedId: "" }),
      ...(key === "roomId" && { bedId: "" }),
    }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { data } = await bookingsApi.create({ ...form, propertyId });
      toast("Booking request sent to the landlord");
      navigate("/bookings", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  if (loading)
    return (
      <>
        <PageTitle title="Choose your bed" />
        <LoadingSkeleton rows={6} />
      </>
    );
  if (error || !property)
    return (
      <>
        <PageTitle title="Choose your bed" />
        <ErrorState message={error || "Property not found"} />
      </>
    );
  return (
    <>
      <PageTitle
        eyebrow="Secure a bed"
        title={`Request a stay at ${property.title}`}
        description="The bed stays available until the landlord approves your request. Confirmation is the step that protects it for you."
      />
      <div className="form-card booking-form-card">
        <div className="booking-summary">
          <strong>{formatCurrency(property.rent)} / month</strong>
          <span>
            {formatCurrency(property.deposit)} security deposit ·{" "}
            {property.availability?.availableBeds || 0} available beds
          </span>
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Select
              label="Floor"
              value={form.floorId}
              onChange={(event) => update("floorId", event.target.value)}
              required
            >
              <option value="">Choose a floor</option>
              {floors.map((floor) => (
                <option value={floor._id} key={floor._id}>
                  {floor.name}
                </option>
              ))}
            </Select>
            <Select
              label="Room"
              value={form.roomId}
              onChange={(event) => update("roomId", event.target.value)}
              required
              disabled={!form.floorId}
            >
              <option value="">Choose a room</option>
              {selectedFloorRooms.map((room) => (
                <option value={room._id} key={room._id}>
                  Room {room.roomNumber} · {room.sharingType}
                </option>
              ))}
            </Select>
            <Select
              className="full"
              label="Bed"
              value={form.bedId}
              onChange={(event) => update("bedId", event.target.value)}
              required
              disabled={!form.roomId}
            >
              <option value="">Choose an available bed</option>
              {selectedRoomBeds.map((bed) => (
                <option value={bed._id} key={bed._id}>
                  Bed {bed.bedNumber} · {bed.status}
                </option>
              ))}
            </Select>
            <Input
              label="Move-in date"
              type="date"
              value={form.startDate}
              onChange={(event) => update("startDate", event.target.value)}
              min={new Date().toISOString().slice(0, 10)}
              required
            />
            <Input
              label="Expected move-out date"
              type="date"
              value={form.endDate}
              onChange={(event) => update("endDate", event.target.value)}
              min={form.startDate || new Date().toISOString().slice(0, 10)}
              required
            />
            <Textarea
              className="full"
              label="Message to landlord (optional)"
              value={form.note}
              onChange={(event) => update("note", event.target.value)}
              placeholder="Tell the landlord anything useful about your move-in plan."
              maxLength={500}
            />
          </div>
          {error && <ErrorState message={error} />}
          <div className="form-actions">
            <Link
              to={`/properties/${propertyId}`}
              className="btn btn-outline btn-md"
            >
              Cancel
            </Link>
            <Button loading={saving}>Send booking request</Button>
          </div>
        </form>
      </div>
    </>
  );
}
