void AZStreetPawn::BeginPlay(){
 Super::BeginPlay();
 bDistrict=GetWorld()->GetMapName().EndsWith(TEXT("Centre"));
 if(bDistrict)FFileHelper::LoadFileToStringArray(Fleet,*(FPaths::ProjectContentDir()/TEXT("StreetData/District.txt")));
 bReady=LoadCity();
 if(!bReady){UE_LOG(LogTemp,Error,TEXT("Navigation data missing or invalid"));return;}
 Scenery=GetWorld()->SpawnActor<AActor>();
 auto* Base=NewObject<USceneComponent>(Scenery);Scenery->SetRootComponent(Base);Base->RegisterComponent();
 // Use a movable sun, sky and soft diffuse fill even on SM5 without Lumen.
 for(TActorIterator<ADirectionalLight> Sun(GetWorld());Sun;++Sun){
  auto* L=Sun->FindComponentByClass<UDirectionalLightComponent>();if(!L)continue;
  L->SetMobility(EComponentMobility::Movable);Sun->SetActorRotation(FRotator(-43,-127,0));
  L->SetIntensity(7.5f);L->SetLightSourceAngle(2.3f);L->SetLightColor(FLinearColor(1.f,.94f,.84f));
 }
 for(TActorIterator<ASkyLight> Sky(GetWorld());Sky;++Sky){
  auto* L=Sky->FindComponentByClass<USkyLightComponent>();if(!L)continue;
  L->SetMobility(EComponentMobility::Movable);L->SetRealTimeCapture(true);
  L->SetLowerHemisphereColor(FLinearColor(.034f,.033f,.032f));
  L->SetIntensity(2.1f);L->RecaptureSky();
 }
 auto* Fill=NewObject<UDirectionalLightComponent>(Scenery);
 Fill->SetupAttachment(Base);Fill->SetMobility(EComponentMobility::Movable);
 Fill->SetRelativeRotation(FRotator(-37,53,0));Fill->SetCastShadows(false);
 Fill->SetAtmosphereSunLight(false);Fill->SetLightColor(FLinearColor(.73f,.84f,1.f));
 Fill->SetIntensity(bDistrict?.25f:1.36f);Fill->RegisterComponent();
 if(bDistrict)DistrictSun();
 Detail();CarRoot=Group();Sedan(CarRoot,0x29475a);
 uint32 Colors[]={0xa22e28,0x56726e,0xe2dfd4,0x192835,0x947152,0x637782,0x373138};
 for(int32 I=0;I<34;++I){
  FCrowd N;
  if(I<10){N.Root=Group();N.bCar=true;Sedan(N.Root,Colors[I%7]);}
  else N=Person(Colors[I%7]);
  N.Dir=I%2?1.:-1.;N.Speed=N.bCar?7.7:1.13+(I%5)*.088;
  N.Lane=N.bCar?1.57:4.7+.35*(I%3);N.At=FMath::Fmod(61.+I*73.3,Length);Crowd.Add(N);
 }
 if(bDistrict){StreetTrees();PrepareWalkers();}
 StartAt(0);if(bDistrict)DistrictView(7);
 WorldTick(0);UpdateView(0);
 Nickname=FString::Printf(TEXT("Putnik%04d"),FMath::RandRange(1,9999));
 FParse::Value(FCommandLine::Get(),TEXT("Nick="),Nickname);
 FParse::Value(FCommandLine::Get(),TEXT("Room="),Room);
 Room=Room.ToLower();
 bTest=FParse::Param(FCommandLine::Get(),TEXT("CityTest"));
 bPhoto=FParse::Param(FCommandLine::Get(),TEXT("CityPhotos"));
 if(bPhoto)bClean=true;
 if(!Room.IsEmpty())Connect();
 int32 Count=0;for(auto& P:Sets)Count+=P.Value->GetInstanceCount();
 UE_LOG(LogTemp,Display,TEXT("ZCITY READY route=%.1fm edges=%d walls=%d detail=%d people=24 cars=10"),Length,Streets.Num(),Walls.Num(),Count);
}
void AZStreetPawn::EndPlay(const EEndPlayReason::Type Reason){
 Disconnect();if(IsValid(Scenery))Scenery->Destroy();Super::EndPlay(Reason);
}
void AZStreetPawn::StartAt(int32 Index){
 if(!Places.IsValidIndex(Index))return;
 if(bYard)Yard(false);
 bMap=bFlying=bCar=false;FrameID=-1;AirH=Jump=VUp=Bob=ViewYaw=0;Vel=FVector::ZeroVector;
 const auto& Place=Places[Index];auto P=Place.P;
 if(Blocked(P.X,P.Y))for(int32 I=1;I<4000;++I){auto V=P+Dir2(2.4*I)*(.52*sqrt(double(I)));if(!Blocked(V.X,V.Y)){P=V;break;}}
 Feet=FVector(P,Surface(P.X,P.Y));Yaw=Place.Yaw;Pitch=Index==0?.385:Index==8?.55:.025;
 CarRoot->SetVisibility(false,true);Car=FZDrive{};
}
void AZStreetPawn::Survey(int32 Id){
 StartAt(8);FrameID=Id;bFlying=true;auto* D=Flight.GetData()+6*Id;
 Feet=FVector(D[0],D[1],Ground(D[0],D[1]));AirH=D[2];Yaw=D[3];Pitch=D[4];
}
void AZStreetPawn::CarToggle(){
 if(bYard)return;
 if(bCar){
  FVector2D Loc(Feet.X,Feet.Y);
  for(int32 J=0;J<120;++J){
   auto Q=Loc+Dir2(Yaw-UE_DOUBLE_PI*.5+J*2.4)*(1.72+.04*J);
   if(!Blocked(Q.X,Q.Y)){Feet=FVector(Q,Surface(Q.X,Q.Y));break;}
  }
  bCar=false;Pitch=ViewYaw=0;CarRoot->SetVisibility(false,true);return;
 }
 FVector2D Pt;int32 I;Nearest({Feet.X,Feet.Y},I,Pt,true);if(I<0)return;
 const auto& S=Streets[I];FVector2D V=(S.B-S.A).GetSafeNormal();
 if((V|Dir2(Yaw))<0)V*=-1;
 for(int32 T=0;T<36;T++){
  auto Q=Pt+Right2(V)*FMath::Min(1.56,S.Half*.45)+V*((T%2?-1:1)*T*1.5);
  if(Blocked(Q.X,Q.Y))continue;
  bool Free=true;for(auto& A:Crowd)if(A.bCar&&FVector::Dist2D(A.Root->GetComponentLocation(),FVector(Q,0)*100)<580)Free=false;
  if(!Free)continue;
  Feet=FVector(Q,Surface(Q.X,Q.Y));Yaw=atan2(V.Y,V.X);Pitch=bDistrict?-.18:-.13;
  Jump=VUp=Bob=AirH=ViewYaw=0;Vel=FVector::ZeroVector;FrameID=-1;bCar=true;bFlying=false;
  Car=FZDrive{};Car.CameraYaw=Yaw;CarRoot->SetVisibility(true,true);break;
 }
}
void AZStreetPawn::Simulate(float Dt,double Ahead,double Side,double Lift,bool Fast,bool Action){
 if(bCar){
  Car.Step(Dt,Ahead,Side,Action,Feet,Yaw,
   [&](double X,double Y){return Surface(X,Y);},
   [&](double X,double Y){int32 I;FVector2D Q;const double R=Nearest({X,Y},I,Q);return I>=0&&R<=Streets[I].Half;},
   [&](double X,double Y){
    if(Blocked(X,Y))return true;
    for(const auto& N:Crowd)if(N.bCar){
     auto Q=N.Root->GetComponentTransform().InverseTransformPosition(FVector(X,Y,Feet.Z)*100);
     if(FMath::Abs(Q.X)<221&&FMath::Abs(Q.Y)<93)return true;
    }
    return false;
   });
  for(auto* WheelPart:DriverWheels)
   WheelPart->SetRelativeRotation(Ang(WheelPart->GetRelativeLocation().X>0?Car.Steer:0,-Car.WheelAngle));
  CarRoot->SetWorldLocationAndRotation(Feet*100,Ang(Yaw,Car.Pitch,Car.Roll));
  return;
 }
 const auto F=Dir2(Yaw);const FVector2D V=(F*Ahead+Right2(F)*Side).GetClampedToMaxSize(1.);
 if(bFlying){
  const double Speed=FMath::Clamp(AirH*.69,6.,850.)*(Fast?2.6:1.);
  Vel=FMath::Lerp(Vel,FVector(V,Lift)*Speed,1.-exp(-Dt*4.1));
  Feet.X=FMath::Clamp(Feet.X+Vel.X*Dt,-3999.,3999.);Feet.Y=FMath::Clamp(Feet.Y+Vel.Y*Dt,-2999.,2999.);
  AirH=FMath::Clamp(AirH+Vel.Z*Dt,5.,3200.);
  Feet.Z=Ground(Feet.X,Feet.Y);return;
 }
 const double Grade=(Surface(Feet.X+V.X,Feet.Y+V.Y)-Surface(Feet.X,Feet.Y));
 const double Speed=(Fast?5.55:1.58)*FMath::Clamp(1.-Grade*.85,.4,1.14);
 Vel=FMath::Lerp(Vel,FVector(V,0)*Speed,1.-exp(-Dt*(Jump>.02?2.:13.)));
 const FVector Prev=Feet;
 int32 Steps=FMath::CeilToInt(Vel.Size()*Dt/.16)+1;
 for(int32 I=0;I<Steps;I++){
  auto Q=Feet+Vel*(Dt/Steps);if(!Blocked(Q.X,Feet.Y))Feet.X=Q.X;if(!Blocked(Feet.X,Q.Y))Feet.Y=Q.Y;
 }
 Feet.Z=FMath::Lerp(Feet.Z,Surface(Feet.X,Feet.Y),1.-exp(-Dt*19));
 if(Action&&Jump==0)VUp=3.75;
 VUp-=10.6*Dt;Jump+=VUp*Dt;if(Jump<=0)Jump=VUp=0;
 double D=FVector::Dist2D(Prev,Feet);
 StepCycle+=D*(Fast?4.35:7.7);Bob=FMath::Lerp(Bob,Jump>0?0.:FMath::Min(.04,D*.011/FMath::Max(.001,double(Dt))),1.-exp(-Dt*15));
}
void AZStreetPawn::UpdateView(float Dt){
 const double Roll=bCar?-.35*Car.Roll:(bLens?.32*Bob*sin(StepCycle*.5):0.);
 Look=Ang(bCar?Car.CameraYaw+ViewYaw:Yaw,Pitch,Roll);
 Eye=Feet+FVector(0,0,bCar?(bDistrict?2.83:2.42):bFlying?AirH:1.73+Jump+(bLens?Bob*sin(StepCycle):0.));
 if(bCar){
  auto Anchor=Feet+FVector(0,0,1.45);Eye-=Look.Vector()*((bDistrict?6.95:5.9)+FMath::Min(1.4,FMath::Abs(Car.Speed)*.045));
  for(double A=.1;A<=1;A+=.075){auto P=FMath::Lerp(Anchor,Eye,A);if(Blocked(P.X,P.Y)){Eye=FMath::Lerp(Anchor,Eye,A-.08);break;}}
  Eye.Z=FMath::Max(Eye.Z,Ground(Eye.X,Eye.Y)+.8);
 }
 double Desired=bFlying?79.:bCar?83.+FMath::Min(11.,FMath::Abs(Car.Speed)*.38):bLens?91.+Bob*90.:84.;
 Fov=FrameID>=0?2*atan(tan(Flight[FrameID*6+5]*.5/Deg)*16/9)*Deg:FMath::Lerp(Fov,Desired,1.-exp(-6*Dt));
 SetActorLocation(Feet*100);
}
void AZStreetPawn::CalcCamera(float Dt,FMinimalViewInfo& Out){
 Out.Location=Eye*100;Out.Rotation=Look;Out.FOV=Fov;Out.bConstrainAspectRatio=FrameID>=0;Out.AspectRatio=16.f/9;
 auto& P=Out.PostProcessSettings;
 Out.PostProcessBlendWeight=1;
 P.bOverride_VignetteIntensity=true;P.VignetteIntensity=bLens&&!bFlying?.29f:.18f;
 P.bOverride_SceneFringeIntensity=true;P.SceneFringeIntensity=bLens&&!bFlying?.15f:0.f;
 P.bOverride_MotionBlurAmount=true;P.MotionBlurAmount=bLens?.105f:0;
 P.bOverride_BloomIntensity=true;P.BloomIntensity=.27f;
 P.bOverride_AutoExposureBias=true;P.AutoExposureBias=bDistrict?-.07f:.12f;
 if(bDistrict){
  P.SceneFringeIntensity=0;
  P.VignetteIntensity=.16f;
  P.bOverride_LocalExposureHighlightContrastScale=true;P.LocalExposureHighlightContrastScale=.82f;
  P.bOverride_LocalExposureShadowContrastScale=true;P.LocalExposureShadowContrastScale=.87f;
  P.bOverride_ColorSaturation=true;P.ColorSaturation=FVector4(1.,1.,1.,1.035);
 }
}
