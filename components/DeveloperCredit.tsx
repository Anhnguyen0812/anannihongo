'use client'

import { useSelectedLayoutSegment } from 'next/navigation'

export function DeveloperCredit() {
    return <span lang="en" className="whitespace-nowrap text-xs text-text-muted">dev by anhngp</span>
}

export function CompactDeveloperCredit() {
    const segment = useSelectedLayoutSegment()

    if (!segment || segment === 'learn' || segment === 'about') return null

    return (
        <footer className="px-4 py-1 text-center leading-none">
            <DeveloperCredit />
        </footer>
    )
}
