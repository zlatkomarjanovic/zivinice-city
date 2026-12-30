FCrowd AZStreetPawn::Person(uint32 Shirt){
 FCrowd N;N.Root=Group();auto* P=N.Root;
 const uint32 Skin=0xc78c66;
 auto Ball=[&](double X,double Y,double Z,double W,double D,double H,uint32 C){Shape(P,SphereMesh,{X,Y,Z},{W,D,H},FRotator::ZeroRotator,C);};
 Ball(0,0,1.15,.29,.435,.64,Shirt);Ball(0,0,.92,.28,.36,.29,0x303341);
 Ball(.017,0,1.598,.202,.196,.269,Skin);Ball(-.018,0,1.682,.211,.215,.153,0x372d24);
 Part(P,0,0,1.39,.105,.109,.12,0,Skin);
 for(int J:{-1,1}){
  auto* Leg=Group();Leg->AttachToComponent(P,FAttachmentTransformRules::KeepRelativeTransform);
  Leg->SetRelativeLocation({0.,J*9.3,88.});
  Shape(Leg,RoundMesh,{0,0,-.414},{.153,.143,.812},FRotator::ZeroRotator,0x303341);
  Shape(Leg,SphereMesh,{.048,0,-.817},{.266,.152,.126},FRotator::ZeroRotator,0x211e22);
  auto* Arm=Group();Arm->AttachToComponent(P,FAttachmentTransformRules::KeepRelativeTransform);
  Arm->SetRelativeLocation({0.,J*21.,136.});
  Shape(Arm,RoundMesh,{0,0,-.127},{.117,.115,.324},FRotator::ZeroRotator,Shirt);
  Shape(Arm,RoundMesh,{.026,0,-.437},{.091,.09,.327},FRotator(-9,0,0),Skin);
  if(J==1){N.L=Leg;N.A=Arm;}else{N.R=Leg;N.B=Arm;}
 }
 return N;
}
void AZStreetPawn::Pose(FCrowd& N,double Phase){
 double Swing=sin(Phase)*21;
 N.L->SetRelativeRotation(FRotator(Swing,0,0));N.R->SetRelativeRotation(FRotator(-Swing,0,0));
 N.A->SetRelativeRotation(FRotator(-Swing*.61,0,0));N.B->SetRelativeRotation(FRotator(Swing*.61,0,0));
}
void AZStreetPawn::WorldTick(float Dt){
 auto At=[&](double S){
  for(int32 I=1;I<Route.Num();I++){auto D=Route[I]-Route[I-1];double Len=D.Size();if(S<=Len)return Route[I-1]+D*(S/Len);S-=Len;}
  return Route.Last();
 };
 for(auto& N:Crowd){
  const double Next=FMath::Fmod(N.At+N.Dir*N.Speed*Dt+Length,Length);
  auto Dir=(At(Next+2)-At(Next-2)).GetSafeNormal()*N.Dir;
  auto Loc=At(Next)+Right2(Dir)*N.Lane;
  double Dist=(FVector2D(Feet.X,Feet.Y)-Loc).Size();
  if(N.bCar&&Time>.05){
   bool Stop=Dist<6&&((FVector2D(Feet.X,Feet.Y)-Loc)|Dir)>0&&!bFlying;
   for(auto& B:Crowd)if(B.bCar&& &B!=&N&&B.Dir==N.Dir&&FMath::Fmod((B.At-N.At)*N.Dir+Length,Length)<6)Stop=true;
   if(Stop)continue;
  }
  N.At=Next;
  if(!N.bCar&&Blocked(Loc.X,Loc.Y))Loc=At(Next)+Right2(Dir)*4.17;
  bool Show=!bYard&&Dist<265&&(!Blocked(Loc.X,Loc.Y)||N.bCar);
  if(N.Root->IsVisible()!=Show)N.Root->SetVisibility(Show,true);
  if(!Show)continue;
  const double Z=N.bCar?Surface(Loc.X,Loc.Y):Ground(Loc.X,Loc.Y)+.12;
  double Tilt=atan(.5*(Ground(Loc.X+Dir.X,Loc.Y+Dir.Y)-Ground(Loc.X-Dir.X,Loc.Y-Dir.Y)));
  N.Root->SetWorldLocationAndRotation(FVector(Loc,Z)*100,Ang(atan2(Dir.Y,Dir.X),N.bCar?Tilt:0));
  if(N.Walker){
   if(Dist<125&&N.NextPose<=Time){
    WalkFrame(N,true);
    N.NextPose=Time+(Dist<16?.012:Dist<55?.04:.1);
   }
  }else if(!N.bCar)Pose(N,N.At*4.8);
 }
}
void AZStreetPawn::Yard(bool On){
 bYard=On;bMap=false;
 for(auto* B:Bricks)B->DestroyComponent();
 Bricks.Reset();Released=0;ShotV=FVector::ZeroVector;
 if(RangeRoot)RangeRoot->SetVisibility(On,true);
 if(Missile)Missile->SetVisibility(false);
 if(!On)return;
 Disconnect();bFlying=bCar=false;FrameID=-1;CarRoot->SetVisibility(false,true);
 Vel=FVector::ZeroVector;Feet=FVector(5986,0,0);Yaw=ViewYaw=Pitch=Jump=VUp=0;
 if(!RangeRoot){
  RangeRoot=Group();RangeRoot->SetWorldLocation({600000.,0.,0.});
  auto* FloorMesh=Part(RangeRoot,0,0,-.6,54,38,.6,0,0x766c63);
  FloorMesh->SetCollisionProfileName(TEXT("BlockAllDynamic"));
  for(int J:{-1,1}){
   Part(RangeRoot,0,J*17.,0,51,.32,3,0,0x363e43);
   for(int I=-24;I<=24;I+=4)Part(RangeRoot,I,J*16.71,0,.14,.3,3.3,0,0xe3a633);
  }
  for(int I=-20;I<22;I+=2)for(int J:{-1,1})Part(RangeRoot,I,J*9.,0,1.4,.12,.014,0,0xf1cb38);
  Missile=Shape(RangeRoot,SphereMesh,{0,0,0},{.42,.18,.18},FRotator::ZeroRotator,0xf99722);Missile->SetVisibility(false);
 }
 for(int J=0;J<16;++J)for(int I=0;I<25;++I){
  auto* B=Part(RangeRoot,7,(I-12)*.74+(J%2)*.33,J*.423,.732,.61,.416,0,(I+J)%4?0xa4563d:0xba6a44);
  B->SetCollisionProfileName(TEXT("BlockAllDynamic"));Bricks.Add(B);
 }
}
void AZStreetPawn::Fire(){
 if(!bYard||Time-LastShot<.52||!ShotV.IsNearlyZero())return;
 LastShot=Time;Shot=Eye+Look.Vector()*.7;ShotV=Look.Vector()*58;Missile->SetWorldLocation(Shot*100);Missile->SetVisibility(true);
}
void AZStreetPawn::UpdateRange(double Dt){
 if(ShotV.IsNearlyZero())return;
 auto Next=Shot+ShotV*Dt;
 FHitResult Hit;
 if(GetWorld()->LineTraceSingleByChannel(Hit,Shot*100,Next*100,ECC_Visibility)){
  for(auto* B:Bricks){
   FVector D=B->GetComponentLocation()-Hit.ImpactPoint;
   if(D.Size()<238&&!B->IsSimulatingPhysics()){
    B->SetSimulatePhysics(true);++Released;
    B->AddImpulse((D.GetSafeNormal()+FVector(.6,0,.45))*(480+3*(238-D.Size())),NAME_None,true);
   }
  }
  // Release unsupported courses of the split wall.
  for(int I=25;I<Bricks.Num();I++)if(Bricks[I-25]->IsSimulatingPhysics()&&!Bricks[I]->IsSimulatingPhysics()){
   Bricks[I]->SetSimulatePhysics(true);++Released;
  }
  ShotV=FVector::ZeroVector;
 }
 Shot=Next;Missile->SetWorldLocation(Shot*100);
 if(Time-LastShot>1.3)ShotV=FVector::ZeroVector;
 if(ShotV.IsNearlyZero())Missile->SetVisibility(false);
}
