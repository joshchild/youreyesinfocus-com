import homepage from "../../data/homepage.json";

export default function Booking() {
  const { booking } = homepage;

  return (
    <section className="booking" aria-labelledby="booking-title">
      <div className="shell booking-inner">
        <h2 id="booking-title">{booking.title}</h2>
        <a
          className="action action-dark"
          href={booking.link.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {booking.link.label}
        </a>
      </div>
    </section>
  );
}
