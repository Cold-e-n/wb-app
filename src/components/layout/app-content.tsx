import { useLocation } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

type AppContentProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  fluid?: boolean
}

// Route yang butuh konten lebih lebar (termasuk turunannya)
const WIDE_CONTENT_ROUTES = [
  '/instructions-order',
  '/fabric-constructions',
  '/weft-consumption',
]

export const AppContent = ({
  fixed,
  fluid,
  className,
  children,
  ...props
}: AppContentProps) => {
  const { pathname } = useLocation()
  const isWideRoute = WIDE_CONTENT_ROUTES.some((prefix) =>
    pathname.startsWith(prefix),
  )

  return (
    <main
      data-layout={fixed ? 'fixed' : 'auto'}
      className={cn(
        'px-10 py-6 print:p-0',
        fixed && 'flex grow flex-col overflow-hidden',
        !fluid &&
          (isWideRoute
            ? '@8xl/content:mx-auto @8xl/content:w-full @8xl/content:max-w-400'
            : '@7xl/content:mx-auto @7xl/content:w-full @7xl/content:max-w-400'),
        className,
      )}
      {...props}
    >
      {children}
    </main>
  )
}
