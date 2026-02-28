export const REALTIME_PREVIEW = `
    <!doctype html>
    <html>
    <body>
        <h3>Product changes stream</h3>
        <pre id="output"></pre>
        <script>
            const output = document.getElementById('output');
            const events = new EventSource('/products/stream');
            events.onmessage = (event) => {
                const line = '[' + new Date().toISOString() + '] ' + event.data;
                output.textContent = line + '\n' + output.textContent;
            };
            events.onerror = () => {
                output.textContent = '[stream disconnected]\n' + output.textContent;
            };
        </script>
    </body>
    </html>
`;