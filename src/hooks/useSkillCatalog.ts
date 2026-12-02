import { useEffect, useState } from "react";
import { SKILL_REGISTRY } from "@/data/skillRegistry";
import { loadSkillCatalog, SKILL_CATALOG_EVENT } from "@/lib/skillCatalog";

export const useSkillCatalog = () => {
  const [skills, setSkills] = useState(SKILL_REGISTRY);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      setLoading(true);
      void loadSkillCatalog()
        .then((catalog) => { if (active) setSkills(catalog); })
        .catch(() => { if (active) setSkills(SKILL_REGISTRY); })
        .finally(() => { if (active) setLoading(false); });
    };
    refresh();
    window.addEventListener(SKILL_CATALOG_EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(SKILL_CATALOG_EVENT, refresh);
    };
  }, []);

  return { skills, loading };
};

export const useSkillById = (skillId: string | undefined) => {
  const { skills, loading } = useSkillCatalog();
  const skill = skillId ? skills.find((item) => item.id === skillId.toLowerCase()) : undefined;
  return { skill, loading };
};