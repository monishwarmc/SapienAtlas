import './style.css'
export const metadata = {
  title: 'SapienAtlas · Interactive human anatomy',
  authors: [{name:'Monishwar M C'}],
  description: 'An interactive study of adult anatomy, movement and cell function.',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
