#include "Streets.h"
#include "ProceduralMeshComponent.h"
#include "Camera/CameraTypes.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"
#include "GameFramework/PlayerController.h"
#include "Engine/Canvas.h"
#include "Engine/World.h"
#include "Engine/StaticMesh.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/MemoryReader.h"
#include "WebSocketsModule.h"
#include "IWebSocket.h"
#include "Json.h"
#include "InputCoreTypes.h"
#include "EngineUtils.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "HAL/IConsoleManager.h"
#include "Engine/SkyLight.h"
#include "Components/SkyLightComponent.h"
#include "Components/DirectionalLightComponent.h"

namespace {
constexpr double Deg=180.0/UE_DOUBLE_PI;
FColor Ink(uint32 C){return FColor((C>>16)&255,(C>>8)&255,C&255);}
FRotator Ang(double A,double P=0,double R=0){return FRotator(P*Deg,A*Deg,R*Deg);}
FVector2D Dir2(double A){return FVector2D(cos(A),sin(A));}
FVector2D Right2(FVector2D V){return FVector2D(-V.Y,V.X);}
int32 Cell(double X,double Y){return FMath::FloorToInt(X/32)*1024+FMath::FloorToInt(Y/32);}
FVector2D Project2(FVector2D P,FVector2D A,FVector2D B){
 const FVector2D D=B-A;
 return A+D*FMath::Clamp(((P-A)|D)/FMath::Max(D.SizeSquared(),.00001),0.,1.);
}
}
AZTownMode::AZTownMode(){DefaultPawnClass=AZStreetPawn::StaticClass();HUDClass=AZTownHUD::StaticClass();}
AZStreetPawn::AZStreetPawn(){
 PrimaryActorTick.bCanEverTick=true;
 SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Body")));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> C(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> S(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> R(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
 static ConstructorHelpers::FObjectFinder<UMaterialInterface> M(TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
 CubeMesh=C.Object;RoundMesh=R.Object;SphereMesh=S.Object;Palette=M.Object;
}
#include "District.inl"
bool AZStreetPawn::LoadCity(){
 TArray<uint8> Bytes;
 if(!FFileHelper::LoadFileToArray(Bytes,*(FPaths::ProjectContentDir()/TEXT("StreetData/Grid.dat"))))return false;
 FMemoryReader In(Bytes);
 auto I=[&](){int32 V=0;In<<V;return V;};
 auto F=[&](){float V=0;In<<V;return V;};
 auto Str=[&](){int32 N=I();if(N<=0||N>4096)return FString();TArray<char> B;B.SetNumZeroed(N+1);In.Serialize(B.GetData(),N);return FString(UTF8_TO_TCHAR(B.GetData()));};
 auto Line=[&](){TArray<FVector2D> P;int32 N=I();for(int32 J=0;J<N&&J<100000;++J){float X=F(),Y=F();P.Emplace(X,Y);}return P;};
 auto Add=[](TMap<int32,TArray<int32>>& Map,int32 Id,FBox2D Bounds){
  for(int32 A=FMath::FloorToInt(Bounds.Min.X/32);A<=FMath::FloorToInt(Bounds.Max.X/32);++A)
   for(int32 B=FMath::FloorToInt(Bounds.Min.Y/32);B<=FMath::FloorToInt(Bounds.Max.Y/32);++B)Map.FindOrAdd(A*1024+B).Add(Id);
 };
 if(I()!=502)return false;
 int32 W=I(),N=I(),K=I(),Shots=I();
 if(W<1||W>30000||N<1||N>30000||K<14||K>5000||Shots!=2)return false;
 Terrain.SetNum(421*421);In.Serialize(Terrain.GetData(),Terrain.Num()*4);
 for(int32 J=0;J<W;++J){auto P=Line();if(P.Num()<3)return false;Add(Built,J,FBox2D(P).ExpandBy(.55));Walls.Add(MoveTemp(P));}
 for(int32 J=0;J<N;++J){
  FString Name=Str();float Half=F();auto P=Line();
  for(int32 T=1;T<P.Num();T++){
   FBox2D B(ForceInit);B+=P[T-1];B+=P[T];
   Add(Roads,Streets.Num(),B.ExpandBy(12+FMath::Abs(Half)));
   Streets.Add({P[T-1],P[T],Half,Name});
  }
 }
 for(int32 J=0;J<K;++J){FString Name=Str();float X=F(),Y=F(),H=F();Places.Add({Name,{X,Y},H});Found.Add(J);}
 for(int32 J=0;J<Shots*6;++J)Flight.Add(F());
 // Join the two surveyed Oslobodjenja ways in the centre-to-gate direction.
 for(const auto& S:Streets)if(S.Name==TEXT("Oslobođenja")&&S.A.X>S.B.X){if(Route.IsEmpty())Route.Add(S.A);Route.Add(S.B);}
 for(int32 J=Streets.Num()-1;J>=0;--J){const auto& S=Streets[J];if(S.Name==TEXT("Oslobođenja")&&S.A.X<S.B.X)Route.Add(S.A);}
 for(int32 J=1;J<Route.Num();++J)Length+=(Route[J]-Route[J-1]).Size();
 return !In.IsError()&&In.AtEnd()&&Length>350;
}
double AZStreetPawn::Ground(double X,double Y)const{
 if(Terrain.IsEmpty())return 0;
 double A=FMath::Clamp(X*.05+210,0.,419.999),B=FMath::Clamp(Y*.05+210,0.,419.999);
 int32 J=int32(A)+421*int32(B);A-=int32(A);B-=int32(B);
 return (Terrain[J]*(1-A)+Terrain[J+1]*A)*(1-B)+(Terrain[J+421]*(1-A)+Terrain[J+422]*A)*B;
}
bool AZStreetPawn::Blocked(double X,double Y)const{
 if(bYard)return FMath::Abs(X-6000)>23||FMath::Abs(Y)>16;
 if(bDistrict&&!bCar&&X>80&&X<128&&Y> -325&&Y< -291){
  const double H=HallFloor(X,Y);
  if(H> -2)return H<0;
 }
 if(FMath::Abs(X)>3999||FMath::Abs(Y)>2999)return true;
 const auto* List=Built.Find(Cell(X,Y)); if(!List)return false;
 const FVector2D P(X,Y);
 for(int32 Id:*List){
  bool Inside=false;const auto& L=Walls[Id];auto A=L.Last();
  for(auto B:L){
   if((A.Y>Y)!=(B.Y>Y)&&X<(B.X-A.X)*(Y-A.Y)/(B.Y-A.Y)+A.X)Inside=!Inside;
   if((Project2(P,A,B)-P).SizeSquared()<.113)return true;
   A=B;
  }
  if(Inside)return true;
 }
 return false;
}
double AZStreetPawn::Nearest(const FVector2D& P,int32& Seg,FVector2D& Foot,bool Wide)const{
 double Best=1.e20; Seg=-1;
 auto Visit=[&](int32 I){
  const auto& S=Streets[I]; if(S.Half<(Wide?2.3f:0.f))return;
  auto Q=Project2(P,S.A,S.B);double D=(Q-P).SizeSquared();
  if(D<Best){Seg=I;Best=D;Foot=Q;}
 };
 if(Wide){for(int32 I=0;I<Streets.Num();I++)Visit(I);}
 else if(const auto* L=Roads.Find(Cell(P.X,P.Y)))for(int32 I:*L)Visit(I);
 return sqrt(Best);
}
double AZStreetPawn::Surface(double X,double Y)const{
 if(bYard)return 0;
 if(bDistrict&&!bCar&&X>80&&X<128&&Y> -325&&Y< -291){
  const double Floor=HallFloor(X,Y);
  if(Floor>=0)return 7.856+Floor;
 }
 double H=Ground(X,Y);int32 J;FVector2D Q;
 const double Dist=Nearest({X,Y},J,Q);
 return H+.035+(J<0?0:.125*FMath::Clamp(Streets[J].Half+1.-Dist,0.,1.));
}
UMaterialInterface* AZStreetPawn::Tint(uint32 Color){
 if(auto* M=Paints.Find(Color))return M->Get();
 auto* M=UMaterialInstanceDynamic::Create(Palette,this);
 M->SetVectorParameterValue(TEXT("Color"),FLinearColor::FromSRGBColor(Ink(Color)));
 Paints.Add(Color,M);return M;
}
USceneComponent* AZStreetPawn::Group(){
 auto* P=NewObject<USceneComponent>(Scenery);
 P->SetupAttachment(Scenery->GetRootComponent());P->RegisterComponent();return P;
}
UStaticMeshComponent* AZStreetPawn::Shape(USceneComponent* Parent,UStaticMesh* Mesh,const FVector& Pt,const FVector& Dims,const FRotator& Rot,uint32 Color){
 auto* P=NewObject<UStaticMeshComponent>(Scenery);P->SetupAttachment(Parent);P->SetStaticMesh(Mesh);
 P->SetMaterial(0,Tint(Color));P->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 P->SetRelativeTransform(FTransform(Rot,Pt*100,Dims));P->RegisterComponent();return P;
}
UStaticMeshComponent* AZStreetPawn::Part(USceneComponent* Root,double x,double y,double z,double w,double d,double h,double rot,uint32 color,double pitch){
 return Shape(Root,CubeMesh,{x,y,z+h*.5},{w,d,h},Ang(rot,pitch),color);
}
void AZStreetPawn::Wheel(USceneComponent* Root,double x,double y,double z,double r,double w,uint32 color){
 Shape(Root,RoundMesh,{x,y,z},{r*2,r*2,w},FRotator(0,0,90),color);
}
void AZStreetPawn::Box(double x,double y,double z,double w,double d,double h,double rot,uint32 color){
 auto*& Set=Sets.FindOrAdd(color);
 if(!Set){
  Set=NewObject<UInstancedStaticMeshComponent>(Scenery);Set->SetupAttachment(Scenery->GetRootComponent());Set->SetStaticMesh(CubeMesh);
  Set->SetMaterial(0,Tint(color));Set->SetCollisionEnabled(ECollisionEnabled::NoCollision);Set->SetCullDistances(26000,32000);Set->RegisterComponent();
 }
 Set->AddInstance(FTransform(Ang(rot),FVector(x,y,z+h*.5)*100,FVector(w,d,h)));
}
void AZStreetPawn::Sign(double x,double y,double z,double rot,double h,uint32 color,const TCHAR* label){
 auto* P=NewObject<UTextRenderComponent>(Scenery);P->SetupAttachment(Scenery->GetRootComponent());
 P->SetRelativeLocationAndRotation(FVector(x,y,z)*100,Ang(rot+UE_DOUBLE_PI*.5));
 P->SetText(FText::FromString(label));P->SetWorldSize(h*100);P->SetTextRenderColor(Ink(color));P->SetHorizontalAlignment(EHTA_Center);P->SetVerticalAlignment(EVRTA_TextCenter);P->SetCullDistance(14500);P->RegisterComponent();
}
void AZStreetPawn::Sedan(USceneComponent* Root,uint32 Paint){
 if(bDistrict&&DistrictVehicle(Root))return;
#include "Autos.inl"
}
void AZStreetPawn::Detail(){
 if(!bDistrict){
#include "Frontages.inl"
 }
#include "West.inl"
#include "Junction.inl"
}

#include "Play.inl"
#include "Motion.inl"
#include "Social.inl"
#include "Controls.inl"
#include "Display.inl"
