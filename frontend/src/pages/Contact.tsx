import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';

export function Contact() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 animate-fade-in">
      <h1 className="page-title">Talk to the club</h1>
      <p className="muted mt-2 max-w-2xl">
        Booking a slot is fully online. For private sessions, coaching, corporate
        events or anything else, reach the reception desk directly.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="card p-6">
          <p className="label flex items-center gap-2"><MapPin size={13} /> Address</p>
          <p className="text-sm text-slate-200">Apex Padel Club, Main Hall, Gulshan-e-Iqbal, Karachi</p>
        </div>
        <div className="card p-6">
          <p className="label flex items-center gap-2"><Phone size={13} /> Phone</p>
          <p className="text-sm text-slate-200">+92 300 1234567</p>
        </div>
        <div className="card p-6">
          <p className="label flex items-center gap-2"><Mail size={13} /> Email</p>
          <p className="text-sm text-slate-200">play@apexpadel.example</p>
        </div>
        <div className="card p-6">
          <p className="label flex items-center gap-2"><Clock size={13} /> Hours</p>
          <p className="text-sm text-slate-200">Every day 08:00 – 23:00</p>
        </div>
      </div>

      <div className="card mt-8 p-8 text-center">
        <p className="font-display text-xl font-bold text-white">Need a court right now?</p>
        <p className="muted mt-1">Real-time availability is one click away.</p>
        <Link to="/book" className="btn-primary mt-4 px-6">Book a court</Link>
      </div>
    </div>
  );
}