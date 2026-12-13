import PublicSiteHeader from "@/components/public-site-header";
import { HourlyProjectList } from "@/components/hourly-projects";

export default function ProjectsPage() {
  return <><PublicSiteHeader activePath="/account/projects" showSearch={false} /><HourlyProjectList mode="customer" /></>;
}
