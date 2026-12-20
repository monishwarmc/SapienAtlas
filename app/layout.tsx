import "./style.css";
export const metadata = {
  title: "SapienAtlas · Interactive human anatomy",
  authors: [{ name: "Monishwar M C" }],
  description:
    "An interactive study of adult anatomy, movement and cell function.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2201259254165905"
          crossOrigin="anonymous"
        ></script>
        <meta
          name="google-adsense-account"
          content="ca-pub-2201259254165905"
        ></meta>
      </head>
      <body>{children}</body>
    </html>
  );
}
