import './globals.css'

export const metadata = {
  title: 'My Website',
  description: 'My Website',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}