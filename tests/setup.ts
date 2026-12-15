import { preview } from 'vite'

export default async function setup() {
  // Own the preview in this process so teardown works on Windows without taskkill.
  const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
  return async () => {
    server.httpServer.closeAllConnections()
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    )
  }
}
