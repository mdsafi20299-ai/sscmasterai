import { ArrowLeft, ChevronRight } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { PROFILE_CATEGORIES, PROFILE_CATEGORY_ORDER } from "@/data/profileCategories";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { isGuideClass } from "@/lib/guideCatalog";

const ProfileCategoryPage = () => {
  const navigate = useNavigate();
  const { category: categoryId } = useParams();
  const { studentClass } = useSchoolLibrary();
  const category = PROFILE_CATEGORY_ORDER
    .map((id) => PROFILE_CATEGORIES[id])
    .find((item) => item.id === categoryId);

  if (!category) {
    return (
      <AppLayout>
        <main className="mx-auto max-w-xl space-y-4 px-5 py-12 text-center">
          <h1 className="text-lg font-bold text-foreground">এই Profile বিভাগটি পাওয়া যায়নি</h1>
          <Button type="button" onClick={() => navigate("/profile")}>Profile-এ ফিরে যাও</Button>
        </main>
      </AppLayout>
    );
  }

  const CategoryIcon = category.icon;

  return (
    <AppLayout>
      <header className="header-dark px-4 pb-5 pt-5 sm:px-6">
        <div className="mx-auto w-full max-w-6xl">
          <Button type="button" variant="ghost" size="sm" onClick={() => navigate("/profile")} className="mb-4 gap-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" /> Profile
          </Button>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary-foreground/10 text-primary-foreground">
              <CategoryIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-primary-foreground/70">SSC MASTER AI · PROFILE</p>
              <h1 className="text-lg font-black text-primary-foreground">{category.label}</h1>
              <p className="text-xs text-primary-foreground/80">{category.description}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
        <nav className="grid grid-cols-3 gap-2 border-b border-border pb-4" aria-label="Profile category screens">
          {PROFILE_CATEGORY_ORDER.map((id) => {
            const item = PROFILE_CATEGORIES[id];
            const Icon = item.icon;
            return (
              <Button
                key={id}
                type="button"
                variant={item.id === category.id ? "default" : "outline"}
                aria-current={item.id === category.id ? "page" : undefined}
                onClick={() => navigate(`/profile/category/${item.id}`)}
                className="h-auto min-h-11 flex-col gap-1 rounded-md px-2 py-2 text-[10px] font-bold sm:flex-row sm:text-xs"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Button>
            );
          })}
        </nav>

        <div className="space-y-7">
          {category.groups.map((group) => (
            <section key={group.title} className="space-y-3 border-b border-border pb-6 last:border-b-0" aria-label={group.title}>
              <div>
                <h2 className="text-sm font-bold text-foreground">{group.title}</h2>
                {group.description && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{group.description}</p>}
              </div>
              {group.notice && <p role="note" className="border-l-2 border-primary px-3 py-2 text-xs leading-relaxed text-muted-foreground">{group.notice}</p>}
              <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const guideItem = item.label === "Test Papers" && isGuideClass(studentClass);
                  const label = guideItem ? "Guides" : item.label;
                  const description = guideItem ? "Made Easy, Panjeree, Lecture ও Anupam গাইড" : item.description;
                  const route = guideItem ? "/test-paper" : item.route;
                  return (
                    <Button
                      key={item.label}
                      type="button"
                      variant="outline"
                      onClick={() => navigate(route)}
                      aria-label={`${label}: ${description}`}
                      className="h-auto min-h-[68px] justify-start gap-3 whitespace-normal rounded-md border-border bg-card/80 px-3 py-2.5 text-left"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold leading-tight text-foreground">{label}</span>
                        <span className="mt-1 block text-[10px] font-normal leading-snug text-muted-foreground">{description}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </Button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>
    </AppLayout>
  );
};

export default ProfileCategoryPage;