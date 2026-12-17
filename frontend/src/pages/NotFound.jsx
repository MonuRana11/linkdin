import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState, Logo } from "../components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas p-6">
      <div className="card w-full max-w-lg p-6 text-center">
        <Logo className="mb-2" />
        <EmptyState icon={Compass} title="404 - Page not found" text="The page you're looking for doesn't exist or has been moved."
          action={<Link to="/" className="btn-primary">Go to your feed</Link>} />
      </div>
    </div>
  );
}
