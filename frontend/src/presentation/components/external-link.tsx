import type { ComponentChildren } from 'preact';

export function ExternalLink({ href, class: className, children }: { href: string; class?: string; children: ComponentChildren }) {
    return (
        <a class={className} href={href} target="_blank" rel="noopener">
            {children}
        </a>
    );
}

export const withoutProtocol = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, '');
export const phoneLink = (phone: string): string => `tel:${phone.replace(/\s/g, '')}`;
