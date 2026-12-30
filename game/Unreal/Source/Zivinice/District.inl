// Local positions in metres, matching the Street/District frame used by the exporter.
namespace {
double HallFloor(double X,double Y){
 // -2 outside the replacement, -1 structural walls and columns.
 const double A=.354+UE_DOUBLE_PI/4,DX=X-115.63,DY=Y+305.72;
 const double U=cos(A)*DX-sin(A)*DY,V=sin(A)*DX+cos(A)*DY;
 const double W=FMath::Abs(U),R=U*U+V*V;
 if(W<.888 && V>=-13.46 && V< -7.94)return 3.89;
 if(R<8.24*8.24 && V<7.69){
  if((U< -2.92&&U> -4.54&&V>3.81)||FMath::Square(U-4.52)+FMath::Square(V-6.13)<1.16||
     (FMath::Abs(W-4.43)<.49&&FMath::Abs(V+4.29)<.49)||(W<1.38&&V>7.15))return -1;
  return 3.89;
 }
 if(R<9.51*9.51||(W<1.33&&V>=-13.46&&V< -7.94))return -1;
 if(V>=-25.3&&V< -13.46){
  if(W>(V< -22.1?7.53:5.26))return W<7.98?-1:-2;
  if((V> -18.58&&W>4.91)||FMath::Square(U-4.98)+FMath::Min(FMath::Square(V+19.45),FMath::Square(V+15.08))<.2601)return -1;
  if(V< -18.58&&FMath::Abs(W-.41)<.209)return -1;
  if(V>=-18.58)return V< -13.88||W<.9?3.89:-1;
  return .11+.18*FMath::Min(21,1+FMath::FloorToInt((V+25.3)/.32));
 }
 return (V> -13.46&&V< -9.2&&W<8.25)?-1:-2;
}
}
void AZStreetPawn::DistrictSun(){
 // Sunlight directions point from the sun down to the ground.
 const float Elevation[]={26,51,13};
 const float Bearing[]={-14,-106,148};
 const float Lux[]={7.4f,11.f,5.6f};
 const FLinearColor Hue[]={FLinearColor(1,.78f,.56f),FLinearColor(1,.97f,.91f),FLinearColor(1,.61f,.36f)};
 for(TActorIterator<ADirectionalLight> It(GetWorld());It;++It){
  auto* L=It->FindComponentByClass<UDirectionalLightComponent>();if(!L)continue;
  It->SetActorRotation(FRotator(-Elevation[SunIndex],Bearing[SunIndex],0));
  L->SetLightSourceAngle(.75f);
  L->SetLightColor(Hue[SunIndex]);
  L->SetIntensity(Lux[SunIndex]);
  L->SetAtmosphereSunLight(true);
  L->SetVolumetricScatteringIntensity(1.5f);
 }
 for(TActorIterator<AExponentialHeightFog> It(GetWorld());It;++It){
  auto* Fog=It->FindComponentByClass<UExponentialHeightFogComponent>();if(!Fog)continue;
  Fog->SetMobility(EComponentMobility::Movable);
  Fog->SetFogDensity(SunIndex==1?.008f:.015f);
  Fog->SetFogHeightFalloff(.26f);
  Fog->SetVolumetricFog(true);
  Fog->SetVolumetricFogDistance(14500.f);
  Fog->SetVolumetricFogScatteringDistribution(.63f);
  Fog->SetVolumetricFogExtinctionScale(SunIndex==1?.62f:1.18f);
 }
 for(TActorIterator<ASkyLight> It(GetWorld());It;++It){
  if(auto* Sky=It->FindComponentByClass<USkyLightComponent>()){
   Sky->SetIntensity(SunIndex==1?1.15f:1.32f);
   Sky->RecaptureSky();
  }
 }
 UE_LOG(LogTemp,Display,TEXT("DISTRICT sun=%d GI=%d reflection=%d virtualShadow=%d"),SunIndex,
  IConsoleManager::Get().FindConsoleVariable(TEXT("r.DynamicGlobalIlluminationMethod"))->GetInt(),
  IConsoleManager::Get().FindConsoleVariable(TEXT("r.ReflectionMethod"))->GetInt(),
  IConsoleManager::Get().FindConsoleVariable(TEXT("r.Shadow.Virtual.Enable"))->GetInt());
}

bool AZStreetPawn::DistrictVehicle(USceneComponent* Root){
 if(Fleet.Num()<2)return false;
 const int32 Index=Root==CarRoot?0:1+TrafficIndex++%FMath::Min(17,Fleet.Num()-1);
 TArray<FString> Row;Fleet[Index].ParseIntoArrayWS(Row);
 if(Row.Num()<18||(Row.Num()-2)%4)return false;
 TArray<UStaticMesh*> Parts;
 Parts.Add(LoadObject<UStaticMesh>(nullptr,*Row[1]));
 for(int32 J=2;J<Row.Num();J+=4)Parts.Add(LoadObject<UStaticMesh>(nullptr,*Row[J]));
 if(Parts.Contains(nullptr))return false;
 for(int32 I=0;I<Parts.Num();++I){
  auto* Piece=NewObject<UStaticMeshComponent>(Scenery);
  Piece->SetupAttachment(Root);Piece->SetMobility(EComponentMobility::Movable);
  Piece->SetStaticMesh(Parts[I]);Piece->SetCollisionEnabled(ECollisionEnabled::NoCollision);
  if(I){
   const int32 J=2+(I-1)*4;
   FVector Loc(FCString::Atod(*Row[J+1]),FCString::Atod(*Row[J+2]),FCString::Atod(*Row[J+3]));
   double Scale=Index==0?1.:Loc.Z/.31;
   Piece->SetRelativeLocation(Loc*100.);
   Piece->SetRelativeScale3D(FVector(Scale,Loc.Y<0?-Scale:Scale,Scale));
   if(Index==0)DriverWheels.Add(Piece);
  }
  Piece->RegisterComponent();
 }
 UE_LOG(LogTemp,Display,TEXT("DISTRICT car=%s wheels=%d"),*Row[0],Parts.Num()-1);
 return true;
}
void AZStreetPawn::DistrictView(int32 Key){
 StartAt(0);
 double X=81.96,Y=-319.62;
 Yaw=.4314;Pitch=.255;
 if(Key==8){X=17.22;Y=-232.256;Yaw=-1.1378;Pitch=.12;}
 if(Key==9){X=113.96;Y=-367.49;Yaw=1.08175;Pitch=.045;}
 if(Key==0){X=111.442;Y=-307.648;Yaw=.4314;Pitch=.133;}
 Feet=FVector(X,Y,Surface(X,Y));
}
// Keep forest geometry shared and locally culled, instead of one city-wide shadow caster.
void AZStreetPawn::StreetTrees(){
 TArray<FString> Lines;
 FFileHelper::LoadFileToStringArray(Lines,*(FPaths::ProjectContentDir()/TEXT("StreetData/Trees.txt")));
 TMap<FString,UInstancedStaticMeshComponent*> Groups;
 for(const FString& Line:Lines){
  TArray<FString> Row;Line.ParseIntoArrayWS(Row);
  if(Row.Num()!=6)continue;
  const FVector P(FCString::Atod(*Row[1]),FCString::Atod(*Row[2]),FCString::Atod(*Row[3]));
  const FString Key=Row[0]+FString::Printf(TEXT("_%d_%d"),FMath::FloorToInt(P.X/140.),FMath::FloorToInt(P.Y/140.));
  auto*& Set=Groups.FindOrAdd(Key);
  if(!Set){
   UStaticMesh* Mesh=LoadObject<UStaticMesh>(nullptr,*Row[0]);if(!Mesh)continue;
   Set=NewObject<UInstancedStaticMeshComponent>(Scenery);
   Set->SetupAttachment(Scenery->GetRootComponent());Set->SetStaticMesh(Mesh);
   Set->SetCollisionEnabled(ECollisionEnabled::NoCollision);
   Set->SetCullDistances(22000,29000);Set->RegisterComponent();
  }
  Set->AddInstance(FTransform(FRotator(0,FCString::Atod(*Row[4]),0),P*100,FVector(FCString::Atod(*Row[5]))));
 }
 UE_LOG(LogTemp,Display,TEXT("DISTRICT tree sections=%d batches=%d"),Lines.Num(),Groups.Num());
}
void AZStreetPawn::PrepareWalkers(){
 const FString Folder=FPaths::ProjectContentDir()/TEXT("StreetData");
 FString Path;
 if(!FFileHelper::LoadFileToString(Path,*(Folder/TEXT("Cast.txt")))||
    !FFileHelper::LoadFileToArray(Clips,*(Folder/TEXT("Cast.bin"))))return;
 auto* Mat=LoadObject<UMaterialInterface>(nullptr,*Path);if(!Mat)return;
 FMemoryReader In(Clips);
 int32 Count=0;
 for(auto& N:Crowd){
  if(N.bCar||In.AtEnd())continue;
  int32 V=0,I=0;In<<V<<I<<N.Frames<<N.Stride;
  if(In.IsError()||V<1||V>50000||I<3||I>240000||I%3||N.Frames<2||N.Frames>120||!(N.Stride>.1f)
     ||In.TotalSize()-In.Tell()<4LL*I+8LL*V+12LL*V*N.Frames)break;
  TArray<int32> Indices;Indices.SetNumUninitialized(I);In.Serialize(Indices.GetData(),I*4);
  if(Indices.ContainsByPredicate([V](int32 J){return J<0||J>=V;}))break;
  TArray<FVector2D> UV;UV.Reserve(V);
  for(int32 J=0;J<V;J++){float U,W;In<<U<<W;UV.Emplace(U,W);}
  N.ClipOffset=In.Tell();In.Seek(N.ClipOffset+12LL*V*N.Frames);
  N.Points.SetNumUninitialized(V);N.Normals.SetNumUninitialized(V);
  N.Walker=NewObject<UProceduralMeshComponent>(Scenery);N.Walker->SetupAttachment(N.Root);
  N.Walker->SetCollisionEnabled(ECollisionEnabled::NoCollision);N.Walker->SetMaterial(0,Mat);
  N.Walker->SetCullDistance(12500);N.Walker->RegisterComponent();
  for(USceneComponent* Child:N.Root->GetAttachChildren())if(Child!=N.Walker)Child->SetHiddenInGame(true,true);
  WalkFrame(N,false);
  TArray<FColor> TintValues;TintValues.Init(FColor(255,255,255,196),V);
  N.Walker->CreateMeshSection(0,N.Points,Indices,N.Normals,UV,TintValues,{},false);
  ++Count;
 }
 UE_LOG(LogTemp,Display,TEXT("DISTRICT animated walkers=%d"),Count);
}
void AZStreetPawn::WalkFrame(FCrowd& N,bool Update){
 const int32 V=N.Points.Num();
 const double Phase=N.At/N.Stride*N.Frames;
 const int32 First=FMath::FloorToInt(Phase);
 const int32 Frame=First%N.Frames;
 const double B=Phase-First,A=1-B;
 const int16* Start=reinterpret_cast<const int16*>(Clips.GetData()+N.ClipOffset);
 const int16* M=Start+6*V*Frame;
 const int16* Next=Start+6*V*((Frame+1)%N.Frames);
 for(int32 J=0;J<V;++J,M+=6,Next+=6){
  N.Points[J]=FVector(A*M[0]+B*Next[0],A*M[1]+B*Next[1],A*M[2]+B*Next[2])*.01;
  N.Normals[J]=FVector(A*M[3]+B*Next[3],A*M[4]+B*Next[4],A*M[5]+B*Next[5]).GetSafeNormal();
 }
 if(Update)N.Walker->UpdateMeshSection(0,N.Points,N.Normals,{},{},{});
}
