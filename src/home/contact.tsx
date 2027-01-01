// src/home/contact.tsx
import Layout from '@theme/Layout';
import React, { useEffect, useState } from 'react';
import './contact.css';

export default function Contact() {
    const [available, setAvailable] = useState(false);
    const [sending, setSending] = useState(false);
    const [notice, setNotice] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/contact', { method: 'HEAD', signal: controller.signal, redirect: 'error' })
            .then(response => setAvailable(response.status === 204))
            .catch(() => setAvailable(false));
        return () => controller.abort();
    }, []);

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (sending) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        setSending(true);
        setNotice('');
        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(Object.fromEntries(data)),
                redirect: 'error',
                signal: AbortSignal.timeout(20000),
            });
            if (response.status === 202) {
                form.reset();
                setNotice('Your message was accepted for delivery.');
            } else if (response.status === 429) {
                setNotice('Too many requests. Try again later or use the email link above.');
            } else if (response.status === 400) {
                setNotice('Check your email address and enter a message.');
            } else {
                setNotice('The form is unavailable. Please use the email link above.');
            }
        } catch {
            setNotice('We could not confirm delivery. Your message is still in the form.');
        } finally {
            setSending(false);
        }
    }

    return (
        <Layout title="Contact" description="Contact LyreLabs about the applications, documentation or a security issue.">
            <main className="lab-contact">
                <h1>Contact LyreLabs</h1>
                <p>For questions or feedback, email <a href="mailto:contact@lyrelabs.app">contact@lyrelabs.app</a>.
                    For a <a href="/.well-known/security.txt">security issue</a>, email us privately and leave out passwords and access tokens.</p>
                {available && (
                    <form onSubmit={submit}>
                        <label>Your email<input name="email" type="email" autoComplete="email" maxLength={254} required disabled={sending} /></label>
                        <label>Message<textarea name="message" rows={7} maxLength={3000} required disabled={sending} /></label>
                        <input name="website" hidden tabIndex={-1} autoComplete="off" />
                        <small>
                            We use your email address to reply to your message.{' '}
                            <a href="/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a>
                        </small>
                        <button className="button button--primary" disabled={sending} type="submit">{sending ? 'Sending…' : 'Send message'}</button>
                        <div role="status">{notice}</div>
                    </form>
                )}
            </main>
        </Layout>
    );
}
