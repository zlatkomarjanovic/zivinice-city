using UnrealBuildTool;
public class ZiviniceTarget : TargetRules
{
 public ZiviniceTarget(TargetInfo Target) : base(Target)
 {
  Type=TargetType.Game;
  DefaultBuildSettings=BuildSettingsVersion.Latest;
  IncludeOrderVersion=EngineIncludeOrderVersion.Latest;
  ExtraModuleNames.Add("Zivinice");
 }
}
