import './globals.css';

export const metadata = {
  title: 'BitiBuzz AI - 15s Ad Generator',
  description: 'Create viral video ads from photos',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}