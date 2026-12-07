import { Phone, Mail, MapPin, Send } from 'lucide-react';
import React, { useState } from 'react';
import { Button, Card, IconBadge, SectionHeader, TextField, TextArea } from '../components/ui';
import { clinic } from '../data/content';

export default function Contact() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1500);
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="bg-white p-12 rounded-4xl shadow-xl border border-ink-100">
          <IconBadge icon={Send} size="lg" round className="h-20 w-20 bg-primary-100 mx-auto mb-8" />
          <h2 className="font-display text-3xl font-semibold text-ink-900 mb-4">Message sent!</h2>
          <p className="text-ink-500 mb-8 leading-relaxed">
            Thank you for reaching out. Our team will get back to you within 24 hours.
          </p>
          <Button onClick={() => setSubmitted(false)}>Send Another Message</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
      <SectionHeader
        as="h1"
        size="page"
        eyebrow="Contact"
        title="Get in touch"
        subtitle="Have questions? We're here to help you on your recovery journey."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Contact Info */}
        <div className="lg:col-span-1 space-y-5">
          {[
            { icon: Phone, title: 'Call Us', value: clinic.phoneDisplay, href: clinic.phoneHref, desc: 'Mon–Sat from 9:30am to 5:30pm' },
            { icon: Mail, title: 'Email Us', value: clinic.email, href: `mailto:${clinic.email}`, desc: 'We reply within 24 hours' },
            { icon: MapPin, title: 'Visit Us', value: clinic.addressLine, href: undefined, desc: clinic.addressArea },
          ].map((item) => (
            <Card key={item.title} className="flex items-start gap-4 transition-all hover:border-primary-300">
              <IconBadge icon={item.icon} />
              <div className="min-w-0">
                <h3 className="font-extrabold text-ink-900 mb-0.5">{item.title}</h3>
                {item.href ? (
                  <a href={item.href} className="text-primary-700 font-bold hover:text-primary-800 transition-colors break-words block">
                    {item.value}
                  </a>
                ) : (
                  <p className="text-primary-700 font-bold break-words">{item.value}</p>
                )}
                <p className="text-ink-400 text-sm mt-0.5">{item.desc}</p>
              </div>
            </Card>
          ))}
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2">
          <Card as="section" padding="lg" className="shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField id="contact-name" label="Full Name" required type="text" placeholder="Your name" autoComplete="name" />
                <TextField id="contact-email" label="Email Address" required type="email" placeholder="you@example.com" autoComplete="email" />
              </div>
              <TextField id="contact-subject" label="Subject" required type="text" placeholder="How can we help?" />
              <TextArea id="contact-message" label="Message" required rows={5} placeholder="Write your message here..." />
              <Button type="submit" size="lg" block loading={loading} icon={Send}>
                Send Message
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
