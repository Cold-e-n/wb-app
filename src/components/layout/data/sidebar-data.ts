import {
  AlignHorizontalJustifyCenter,
  Blocks,
  ClipboardList,
  Cog,
  Cone,
  LayoutGrid,
  Palette,
  RulerDimensionLine,
  Scroll,
  SquareSigma,
  Volleyball,
} from 'lucide-react'

export type SidebarDataType = {
  title: string
  href: string
  icon?: React.ElementType
  iconClassName?: string
}

export type SidebarGroupType = {
  title: string
  items: Array<SidebarDataType>
}

export const sidebarData: Array<SidebarGroupType> = [
  {
    title: 'Overview',
    items: [
      {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutGrid,
      },
    ],
  },
  {
    title: 'General',
    items: [
      {
        title: 'Benang',
        href: '/yarns',
        icon: Volleyball,
      },
      {
        title: 'Kain',
        href: '/fabrics',
        icon: Scroll,
      },
      {
        title: 'Mesin Weaving',
        href: '/weaving-machines',
        icon: Cog,
      },
    ],
  },
  {
    title: 'Instruksi',
    items: [
      {
        title: 'Spek Kain',
        href: '/fabric-specs',
        icon: RulerDimensionLine,
      },
      {
        title: 'Konstruksi Kain',
        href: '/fabric-constructions',
        icon: SquareSigma,
      },
      {
        title: 'Instruksi / Order',
        href: '/instructions-order',
        icon: ClipboardList,
      },
    ],
  },
  {
    title: 'Warping/Beaming',
    items: [
      {
        title: 'Benang Warna',
        href: '/colors',
        icon: Palette,
      },
      {
        title: 'Layout Benang Warna',
        href: '/color-layouts',
        icon: AlignHorizontalJustifyCenter,
      },
      {
        title: 'Posisi Benang Warna',
        href: '/color-positions',
        icon: Blocks,
      },
    ],
  },
  {
    title: 'Weaving',
    items: [
      {
        title: 'Pemakaian Pakan',
        href: '/weft-consumption',
        icon: Cone,
        iconClassName: 'rotate-90',
      },
    ],
  },
]
