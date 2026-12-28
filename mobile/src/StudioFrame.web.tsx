export function StudioFrame({ html }: { html: string }) {
  return (
    <iframe
      sandbox="allow-scripts"
      title="Rotating avatar"
      srcDoc={html}
      style={{ width: '100%', height: '100%', border: 0 }}
    />
  );
}
