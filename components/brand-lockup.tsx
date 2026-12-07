'use client'

type BrandMarkProps = {
  name: string
  src?: string
  className?: string
}

export function BrandMark({ name, src, className = '' }: BrandMarkProps) {
  const initials = name.trim().split(/\s+/).slice(0, 3).map((part) => part[0]).join('').toUpperCase() || 'SML'

  return (
    <span className={`brand-mark ${className}`} aria-hidden="true">
      <span className="brand-mark-fallback">{initials}</span>
      {src && (
        <img
          src={src}
          alt=""
          className="brand-mark-image"
          onError={(event) => event.currentTarget.remove()}
        />
      )}
    </span>
  )
}

export function BrandName({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`brand-name ${className}`}>{name}</span>
}
