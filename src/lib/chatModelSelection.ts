export function shouldUseAllModels(allModelsSelected: boolean, forceSingle = false): boolean {
  return allModelsSelected && !forceSingle;
}