import { Link } from 'react-router'
import { PageHero } from '../components/Hero'

export default function NotFound() {
  return (
    <PageHero title="We couldn't find that page" intro="It may have moved, or the link may be wrong.">
      <Link to="/" className="btn btn-primary mt-8">Go to the home page</Link>
    </PageHero>
  )
}
