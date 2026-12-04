type InquiryRow = {
  id: string;
  property_id: string;
  kind: string;
  preferred_date: string | null;
  message: string;
  status: string;
  created_at: string;
  inquiry_events: { status: string; created_at: string }[] | null;
};
export function inquiryDto(row: InquiryRow) {
  return {
    id: row.id,
    propertyId: row.property_id,
    kind: row.kind,
    preferredDate: row.preferred_date,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    events: (row.inquiry_events ?? [])
      .slice()
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((event) => ({ status: event.status, at: event.created_at })),
  };
}
