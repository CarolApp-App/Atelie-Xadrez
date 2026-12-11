import SwiftUI
import WebKit

struct ContentView: View {
    @State private var isLoading = true
    @State private var hasError = false
    @State private var reloadToken = UUID()

    private let appURL = URL(string: "https://ais-pre-3r46pk5ixwsacytba2pzes-392053739622.us-west2.run.app")!

    var body: some View {
        ZStack {
            Color(red: 0.055, green: 0.063, blue: 0.078)
                .ignoresSafeArea()

            WebViewContainer(
                url: appURL,
                reloadToken: reloadToken,
                isLoading: $isLoading,
                hasError: $hasError
            )
            .ignoresSafeArea(.container, edges: .bottom)

            if isLoading {
                ProgressView()
                    .tint(Color(red: 0.784, green: 0.616, blue: 0.329))
            }

            if hasError {
                VStack(spacing: 14) {
                    Text("Sem conexão no momento")
                        .font(.headline)
                        .foregroundColor(Color(red: 0.953, green: 0.945, blue: 0.925))
                    Text("Verifique sua internet para sincronizar partidas online e salvar na nuvem.")
                        .font(.footnote)
                        .multilineTextAlignment(.center)
                        .foregroundColor(.gray)
                        .padding(.horizontal, 28)
                    Button("Tentar novamente") {
                        hasError = false
                        isLoading = true
                        reloadToken = UUID()
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(Color(red: 0.784, green: 0.616, blue: 0.329))
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(red: 0.055, green: 0.063, blue: 0.078))
            }
        }
    }
}

struct WebViewContainer: UIViewRepresentable {
    let url: URL
    let reloadToken: UUID
    @Binding var isLoading: Bool
    @Binding var hasError: Bool

    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.preferences.javaScriptCanOpenWindowsAutomatically = true
        config.websiteDataStore = .default()

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.055, green: 0.063, blue: 0.078, alpha: 1)
        webView.scrollView.bounces = false
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.load(URLRequest(url: url))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {
        if context.coordinator.lastReloadToken != reloadToken {
            context.coordinator.lastReloadToken = reloadToken
            uiView.load(URLRequest(url: url))
        }
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let parent: WebViewContainer
        var lastReloadToken: UUID

        init(_ parent: WebViewContainer) {
            self.parent = parent
            self.lastReloadToken = parent.reloadToken
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.isLoading = false
            parent.hasError = false
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            parent.isLoading = false
            parent.hasError = true
        }

        func webView(
            _ webView: WKWebView,
            createWebViewWith configuration: WKWebViewConfiguration,
            for navigationAction: WKNavigationAction,
            windowFeatures: WKWindowFeatures
        ) -> WKWebView? {
            if navigationAction.targetFrame == nil, let popupURL = navigationAction.request.url {
                UIApplication.shared.open(popupURL)
            }
            return nil
        }
    }
}
