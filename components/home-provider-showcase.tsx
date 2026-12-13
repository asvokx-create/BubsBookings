import BrandMark from "@/components/brand-mark";
import UiIcon, { type UiIconName } from "@/components/ui-icon";
import styles from "./home-provider-showcase.module.css";

const navigation: Array<{ group: string; entries: Array<[UiIconName, string]> }> = [
  { group: "Business", entries: [["overview", "Overview"], ["projects", "Hourly projects"], ["bookings", "Bookings"], ["opportunities", "Opportunities"], ["calendar", "Calendar"], ["messages", "Messages"], ["customers", "Customers"], ["services", "Listings"]] },
  { group: "Growth", entries: [["marketing", "Marketing"], ["reviews", "Reviews"]] },
  { group: "Financial", entries: [["revenue", "Earnings"], ["billing", "Billing & subscription"]] },
];
const metrics = [
  ["Paid out this month", "$1,250", "Net earnings"],
  ["Upcoming jobs", "3", "Accepted bookings"],
  ["New requests", "2", "Waiting for a response"],
  ["Average rating", "4.9 / 5", "Based on 28 reviews"],
];
const requests = [
  ["JL", "Jamie L.", "Deep cleaning", "May 12", "New"],
  ["SR", "Sam R.", "Deep cleaning", "May 13", "New"],
  ["TK", "Taylor K.", "Standard cleaning", "May 14", "Accepted"],
];

// Illustrative, noninteractive data. Do not replace with account data.
export default function HomeProviderShowcase() {
  return (
    <figure className={styles.showcase}>
      <div className={styles.preview} role="img" aria-label="Sample provider dashboard showing example earnings, upcoming jobs, requests, and average rating. The numbers and bookings are fictional.">
        <div aria-hidden="true">
          <div className={styles.brand}>
            <BrandMark className="h-6 w-6" /><strong>BubsBookings</strong><span className={styles.providerBadge}>Provider</span>
            <span className={styles.switch}>Switch to consumer</span><UiIcon name="bell" /><span className={styles.avatar}>AM</span>
          </div>
          <div className={styles.workspace}>
            <div className={styles.sidebar}>{navigation.map(({ group, entries }) => <div key={group}>
              <small>{group}</small>
              {entries.map(([icon, label]) => <span key={label} className={icon === "overview" ? styles.active : undefined}><UiIcon name={icon} />{label}</span>)}
            </div>)}</div>
            <div className={styles.content}>
              <div className={styles.header}>
                <div className={styles.heading}><small>Today&apos;s overview</small><strong>Welcome, Alex.</strong><span>3 services · Seattle, WA <b>Pro plan</b></span></div>
                <div className={styles.previewActions}><span>Customize page</span><span>+ Add a service</span></div>
              </div>
              <div className={styles.metrics}>{metrics.map(([title, value, note]) => <div key={title}><span>{title}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
              <div className={styles.quick}><div><small>Quick actions</small><strong>What would you like to manage?</strong></div><div><span>+ Add service</span><span>Manage listings</span><span>Update hours</span></div></div>
              <div className={styles.panel}>
                <div className={styles.panelHeading}><div><small>Bookings</small><strong>Latest requests</strong></div><span>View bookings</span></div>
                <ul className={styles.requests}>{requests.map(([initials, name, service, date, status]) =>
                  <li key={name}><span className={styles.avatar}>{initials}</span><div><strong>{name}</strong><small>{service} · {date}</small></div><b>{status}</b></li>
                )}</ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption>Sample dashboard · illustrative earnings, reviews, and bookings.</figcaption>
    </figure>
  );
}
