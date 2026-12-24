import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import App from './App'

export { headFor, publicPaths, SITE_URL } from './lib/head'

export const render = (path, content) =>
  renderToString(<StaticRouter location={path}><App initial={content} /></StaticRouter>)
