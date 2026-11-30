import {Link} from 'react-router-dom';
import {buttonClass} from '../../components/FormField';

export default function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-mist">The page you are looking for does not exist.</p>
      <Link to="/" className={`${buttonClass} mt-6`}>
        Go home
      </Link>
    </div>
  );
}
