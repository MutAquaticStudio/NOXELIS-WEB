/* Re-mounts per navigation so the prototype's view-swap animation
   (viewIn) plays on every route change. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="view">{children}</div>;
}
