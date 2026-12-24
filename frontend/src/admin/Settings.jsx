import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { admin } from '../lib/adminApi'
import Form from './Form'
import { SETTINGS } from './schemas'
import { Loading, Page, useLoad, useToast } from './ui'

export default function Settings() {
  const { name } = useParams()
  const { data, error, reload } = useLoad('/settings')
  const toast = useToast()
  const [version, setVersion] = useState(0) // a new number reloads the preview
  const config = SETTINGS[name]
  if (!config) return <Navigate to="/admin/content" replace />
  return (
    <Page title={config.label}>
      {!data ? <Loading error={error} reload={reload} /> : (
        <div className="grid items-start gap-8 xl:grid-cols-[1fr_21rem]">
        <div className="min-w-0 rounded-3xl bg-white px-5 pt-6 sm:px-8 sm:[&_.sticky]:-mx-8 sm:[&_.sticky]:rounded-b-3xl sm:[&_.sticky]:px-8">
          <Form key={name} fields={config.fields} item={data[name]} onSave={async (body) => {
            await admin(`/settings/${name}`, { method: 'PUT', body })
            toast('Saved. The website is updated.')
            setVersion((v) => v + 1)
          }} />
        </div>
        <Preview key={`${name}-${version}`} path={PREVIEW[name] || '/'} />
        </div>
      )}
    </Page>
  )
}

const PREVIEW = { about: '/about', contact: '/contact' }

/** The real website at phone size, reloaded after each save. */
function Preview({ path }) {
  return (
    <aside aria-label="Website preview" className="sticky top-24 hidden xl:block">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Live preview</h2><a href={path} target="_blank" className="font-semibold text-brand hover:underline">Open page</a></div>
      <div className="h-[41rem] max-h-[calc(100dvh-12rem)] overflow-hidden rounded-[2.25rem] border-8 border-ink bg-ink">
        <iframe title="Website on a phone" src={path} className="h-[122%] w-[122%] origin-top-left scale-[0.82] bg-white" />
      </div>
    </aside>
  )
}
