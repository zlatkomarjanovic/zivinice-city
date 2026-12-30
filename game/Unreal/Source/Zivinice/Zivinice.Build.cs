using UnrealBuildTool;
public class Zivinice : ModuleRules {
 public Zivinice(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
  PublicDependencyModuleNames.AddRange(new string[]{"Core","CoreUObject","Engine","InputCore","Json","WebSockets","PhysicsCore","ProceduralMeshComponent"});
 }
}
