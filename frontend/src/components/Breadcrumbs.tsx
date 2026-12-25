import { useLocation, useNavigate } from "react-router-dom";

const routeLabels: Record<string, string> = {
  "/": "Home",
  "/plan": "Plan your trip",
  "/safari-tours": "Safari tours",
  "/safari-cars": "Safari cars",
  "/account": "My account",
  "/admin": "Admin",
  "/contact": "Contact",
};

function labelFor(path: string): string {
  if (routeLabels[path]) return routeLabels[path];
  if (path.startsWith("/safari-tours/")) return "Safari tour";
  if (path.startsWith("/safari-cars/")) return "Safari vehicle";
  return path;
}

export default function Breadcrumbs() {
  const location = useLocation();
  const navigate = useNavigate();
  const segments = location.pathname.split("/").filter(Boolean);
  const crumbs: { label: string; path: string }[] = [];
  let current = "";
  for (const segment of segments) {
    current += `/${segment}`;
    crumbs.push({ label: labelFor(current), path: current });
  }
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, index) => (
          <li key={crumb.path}>
            {index < crumbs.length - 1 ? (
              <button
                type="button"
                className="text-link"
                onClick={() => navigate(crumb.path)}
              >
                {crumb.label}
              </button>
            ) : (
              <span aria-current="page">{crumb.label}</span>
            )}
            {index < crumbs.length - 1 && <span className="breadcrumb-separator">/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}