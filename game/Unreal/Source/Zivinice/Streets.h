#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Drive.h"
#include "Streets.generated.h"

class IWebSocket;
class UInstancedStaticMeshComponent;
class UStaticMeshComponent;
class UProceduralMeshComponent;
struct FStreet {FVector2D A,B; float Half; FString Name;};
struct FDestination {FString Name; FVector2D P; float Yaw;};
struct FCrowd {
 USceneComponent *Root=nullptr,*L=nullptr,*R=nullptr,*A=nullptr,*B=nullptr;
 double At=0,Speed=0,Lane=0,Dir=1;
 bool bCar=false;
 UProceduralMeshComponent* Walker=nullptr;
 TArray<FVector> Points,Normals;
 int32 Frames=0,ClipOffset=0;
 float Stride=1;
 double NextPose=0;
};
struct FOnline {
 FCrowd Body,Car;
 FString Name;
 FVector Target=FVector::ZeroVector;
 double Yaw=0,Seen=0;
 bool bDrive=false;
};
UCLASS()
class AZTownMode : public AGameModeBase {
 GENERATED_BODY()
public:
 AZTownMode();
};
UCLASS()
class AZTownHUD : public AHUD {
 GENERATED_BODY()
public:
 virtual void DrawHUD() override;
};
UCLASS()
class AZStreetPawn : public APawn {
 GENERATED_BODY()
public:
 AZStreetPawn();
 virtual void BeginPlay() override;
 virtual void Tick(float Seconds) override;
 virtual void CalcCamera(float DeltaTime,FMinimalViewInfo& Out) override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
private:
 friend class AZTownHUD;
 UPROPERTY() TObjectPtr<UStaticMesh> CubeMesh;
 UPROPERTY() TObjectPtr<UStaticMesh> RoundMesh;
 UPROPERTY() TObjectPtr<UStaticMesh> SphereMesh;
 UPROPERTY() TObjectPtr<UMaterialInterface> Palette;
 UPROPERTY() TMap<uint32,TObjectPtr<UMaterialInstanceDynamic>> Paints;
 UPROPERTY() TObjectPtr<AActor> Scenery;
 USceneComponent *CarRoot=nullptr,*RangeRoot=nullptr,*Missile=nullptr;
 TMap<uint32,UInstancedStaticMeshComponent*> Sets;
 TArray<TArray<FVector2D>> Walls;
 TArray<FStreet> Streets;
 TArray<FDestination> Places;
 TMap<int32,TArray<int32>> Built,Roads;
 TArray<FVector2D> Route;
 TArray<float> Terrain,Flight;
 TArray<FCrowd> Crowd;
 TArray<UStaticMeshComponent*> Bricks;
 TMap<FString,FOnline> Friends;
 TSharedPtr<IWebSocket> Socket;
 FZDrive Car;
 FVector Feet=FVector::ZeroVector,Eye=FVector::ZeroVector,Vel=FVector::ZeroVector,Shot=FVector::ZeroVector,ShotV=FVector::ZeroVector;
 FRotator Look=FRotator::ZeroRotator;
 double Yaw=0,Pitch=0,AirH=0,StepCycle=0,Jump=0,VUp=0,Bob=0,ViewYaw=0,Time=0,NextSend=0,LastShot=-1,Length=0,Fov=92;
 bool bCar=false,bFlying=false,bMap=false,bYard=false,bClean=false,bInfo=false,bTest=false,bPhoto=false,bReady=false,bRoom=false,bLens=true;
 int32 Selection=0,Released=0,TestStage=0,FrameID=-1;
 FString Room,Nickname,Status,Search;
 TArray<int32> Found;
 UMaterialInterface* Tint(uint32 Color);
 USceneComponent* Group();
 UStaticMeshComponent* Shape(USceneComponent* Parent,UStaticMesh* Mesh,const FVector& Pt,const FVector& Dims,const FRotator& Rot,uint32 Color);
 UStaticMeshComponent* Part(USceneComponent* Root,double x,double y,double z,double w,double d,double h,double rot,uint32 color,double pitch=0);
 void Wheel(USceneComponent* Root,double x,double y,double z,double r,double w,uint32 color);
 void Box(double x,double y,double z,double w,double d,double h,double rot,uint32 color);
 void Sign(double x,double y,double z,double rot,double h,uint32 color,const TCHAR* label);
 void Sedan(USceneComponent* Root,uint32 Paint);
 void Detail();
 bool bDistrict=false;
 int32 SunIndex=0,TrafficIndex=0;
 TArray<FString> Fleet;
 TArray<UStaticMeshComponent*> DriverWheels;
 bool DistrictVehicle(USceneComponent* Root);
 void DistrictView(int32 Key);
 void DistrictSun();
 TArray<uint8> Clips;
 void StreetTrees();
 void PrepareWalkers();
 void WalkFrame(FCrowd& N,bool Update);
 bool LoadCity();
 double Ground(double x,double y) const;
 bool Blocked(double x,double y) const;
 double Nearest(const FVector2D& P,int32& Seg,FVector2D& Foot,bool bWide=false) const;
 double Surface(double x,double y) const;
 void StartAt(int32 Index);
 void CarToggle();
 void UpdateView(float Dt);
 void Simulate(float Dt,double Ahead,double Side,double Lift,bool Fast,bool Action);
 void WorldTick(float Dt);
 FCrowd Person(uint32 Shirt);
 void Pose(FCrowd& Ped,double Phase);
 void Yard(bool Active);
 void Fire();
 void UpdateRange(double Dt);
 void Connect();
 void Disconnect();
 void Receive(const FString& Payload);
 void NetTick(float Dt);
 void Survey(int32 Id);
 void SmokeTest();
};
