import { WebView } from 'react-native-webview';
export function StudioFrame({ html }: { html: string }) {
  return (
    <WebView
      source={{ html }}
      originWhitelist={['*']}
      scrollEnabled={false}
      allowFileAccess={false}
      domStorageEnabled={false}
      incognito
      onShouldStartLoadWithRequest={(r) => r.url === 'about:blank' || r.url.startsWith('data:text/html')}
    />
  );
}
