import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Twitter, Instagram } from 'lucide-react';
import { asset } from '../lib/utils';
import { showCaseStudy } from '../data/content';

export default function Footer() {
  return (
    <footer className="bg-ink-900 text-ink-200 pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-14">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-block bg-white rounded-2xl px-5 py-4 mb-5">
              <img
                src={asset('logo-vertical.png')}
                alt="Rewake Physio & Rehab"
                className="h-24 w-auto"
              />
            </Link>
            <p className="text-sm leading-relaxed text-ink-300 mb-6">
              Expert physiotherapy care helping you move, recover, and live pain-free. Professional care for all ages.
            </p>
            <div className="flex gap-3">
              {[
                { icon: Facebook, label: 'Facebook' },
                { icon: Twitter, label: 'Twitter' },
                { icon: Instagram, label: 'Instagram' },
              ].map(({ icon: Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="p-2 rounded-full bg-ink-800 text-ink-300 hover:bg-primary-700 hover:text-white transition-colors"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-bold mb-5 text-sm uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-3 text-sm">
              <li><Link to="/" className="hover:text-primary-300 transition-colors">Home</Link></li>
              <li><Link to="/about" className="hover:text-primary-300 transition-colors">About Us</Link></li>
              <li><Link to="/physios" className="hover:text-primary-300 transition-colors">Our Physios</Link></li>
              <li><Link to="/book" className="hover:text-primary-300 transition-colors">Book Appointment</Link></li>
              <li><Link to="/contact" className="hover:text-primary-300 transition-colors">Contact</Link></li>
              {showCaseStudy && (
                <li><Link to="/case-study" className="hover:text-primary-300 transition-colors">Case Study</Link></li>
              )}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white font-bold mb-5 text-sm uppercase tracking-wider">Our Services</h3>
            <ul className="space-y-3 text-sm text-ink-300">
              <li>Sports Injury Rehab</li>
              <li>Post-Surgery Recovery</li>
              <li>Chronic Pain Management</li>
              <li>Pediatric Physiotherapy</li>
              <li>Geriatric Care</li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-white font-bold mb-5 text-sm uppercase tracking-wider">Contact Us</h3>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-primary-400 shrink-0" />
                <span>Highschool Padi, Melattur Road, Pandikkad, PIN 676521, Kerala, India</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-primary-400 shrink-0" />
                <a href="tel:+919074634870" className="hover:text-primary-300 transition-colors">+91 90746 34870</a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary-400 shrink-0" />
                <a href="mailto:rewakephysiotherapy@gmail.com" className="hover:text-primary-300 transition-colors break-all">
                  rewakephysiotherapy@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-ink-800 pt-8 text-center text-xs text-ink-300">
          <p>&copy; {new Date().getFullYear()} Rewake Physio &amp; Rehab. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
