/*
 * СДВГ Панель intentionally does not mutate the active After Effects project.
 * The file stays present so the CEP manifest can keep a harmless ScriptPath.
 */

function sdvg_panel_noop() {
  return "OK";
}
