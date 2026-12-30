using UnrealBuildTool;
public class ZiviniceEditorTarget : TargetRules
{
 public ZiviniceEditorTarget(TargetInfo Target) : base(Target)
 {
  Type=TargetType.Editor;
  DefaultBuildSettings=BuildSettingsVersion.Latest;
  IncludeOrderVersion=EngineIncludeOrderVersion.Latest;
  ExtraModuleNames.Add("Zivinice");
 }
}
