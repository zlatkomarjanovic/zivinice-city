void AZStreetPawn::Tick(float Seconds){
 Super::Tick(Seconds);if(!bReady)return;
 const float Dt=FMath::Clamp(Seconds,.0001f,.08f);Time+=Dt;
 auto* PC=Cast<APlayerController>(GetController());
 if(!PC)return;
 auto Hit=[&](FKey K){return PC->WasInputKeyJustPressed(K);};
 auto Axis=[&](FKey A,FKey B){return double(PC->IsInputKeyDown(A))-double(PC->IsInputKeyDown(B));};
 if(bTest||bPhoto){SmokeTest();WorldTick(Dt);NetTick(Dt);UpdateView(Dt);return;}
 if(Hit(EKeys::Escape)){if(bRoom||bMap||bInfo){bRoom=bMap=bInfo=false;}else if(bYard)StartAt(0);else bInfo=true;return;}
 if(bMap||bRoom){
  FString& Line=bMap?Search:Room;
  bool Edit=Hit(EKeys::BackSpace);
  if(Edit&&!Line.IsEmpty())Line.LeftChopInline(1);
  const TCHAR* Keys=TEXT("abcdefghijklmnopqrstuvwxyz0123456789");
  for(int32 I=0;I<36;++I){
   FKey Key=I<26?FKey(FName(*FString::Chr(TCHAR('A'+I)))):TArray<FKey>{EKeys::Zero,EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five,EKeys::Six,EKeys::Seven,EKeys::Eight,EKeys::Nine}[I-26];
   if(Hit(Key)&&Line.Len()<32){Line.AppendChar(Keys[I]);Edit=true;}
  }
  if(Hit(EKeys::SpaceBar)&&bMap){Line+=TEXT(" ");Edit=true;}
  if(bMap){
   if(Edit){
    auto Plain=[](FString T){return T.ToLower().Replace(TEXT("č"),TEXT("c")).Replace(TEXT("ć"),TEXT("c")).Replace(TEXT("ž"),TEXT("z")).Replace(TEXT("š"),TEXT("s")).Replace(TEXT("đ"),TEXT("d"));};
    Found.Reset();Selection=0;
    for(int32 J=0;J<Places.Num();++J)if(Search.IsEmpty()||Plain(Places[J].Name).Contains(Search))Found.Add(J);
   }
   if(!Found.IsEmpty()){
    Selection=(Selection+Found.Num()+int(Hit(EKeys::Down))-int(Hit(EKeys::Up)))%Found.Num();
    if(Hit(EKeys::Enter))StartAt(Found[Selection]);
   }
  }else if(Hit(EKeys::Enter)){bRoom=false;Connect();}
  NetTick(Dt);UpdateView(Dt);return;
 }
 if(Hit(EKeys::F1))bInfo=!bInfo;
 if(Hit(EKeys::H))bClean=!bClean;
 if(Hit(EKeys::B))bLens=!bLens;
 if(Hit(EKeys::Y)){if(bYard)StartAt(0);else Yard(true);}
 if(Hit(EKeys::R)){if(bYard)Yard(true);else StartAt(0);}
 if(!bYard){
  if(Hit(EKeys::M)){bMap=true;bInfo=false;Search.Empty();Found.Reset();Selection=0;for(int32 J=0;J<Places.Num();++J)Found.Add(J);return;}
  if(Hit(EKeys::J)){if(Socket.IsValid())Disconnect();else{Room.Empty();bRoom=true;bInfo=false;}return;}
  if(Hit(EKeys::G)&&!Friends.IsEmpty()){
   const auto P=Friends.CreateConstIterator().Value().Target;StartAt(0);
   for(int I=0;I<42;++I){auto Q=FVector2D(P.X,P.Y)+Dir2(2.4*I)*(3.5+.2*I);if(!Blocked(Q.X,Q.Y)){Feet=FVector(Q,Surface(Q.X,Q.Y));Yaw=atan2(P.Y-Q.Y,P.X-Q.X);Pitch=0;break;}}
  }
  if(Hit(EKeys::One))StartAt(0);
  if(Hit(EKeys::Two))StartAt(1);
  if(Hit(EKeys::Three))StartAt(9);
  if(Hit(EKeys::Four))StartAt(8);
  if(Hit(EKeys::Five))Survey(0);
  if(Hit(EKeys::Six))Survey(1);
  if(bDistrict){
   if(Hit(EKeys::Seven))DistrictView(7);
   if(Hit(EKeys::Eight))DistrictView(8);
   if(Hit(EKeys::Nine))DistrictView(9);
   if(Hit(EKeys::Zero))DistrictView(0);
   if(Hit(EKeys::T)){SunIndex=(SunIndex+1)%3;DistrictSun();}
  }
  if(Hit(EKeys::C))CarToggle();
  if(Hit(EKeys::F)){
   if(bCar)CarToggle();
   FrameID=-1;bFlying=!bFlying;AirH=bFlying?68:0;Pitch=bFlying?-.72:.0;
   Vel=FVector::ZeroVector;Jump=VUp=0;
   if(!bFlying&&Blocked(Feet.X,Feet.Y)){
    for(int I=1;I<20000;++I){auto Q=FVector2D(Feet.X,Feet.Y)+Dir2(I*2.4)*(.7*sqrt(double(I)));if(!Blocked(Q.X,Q.Y)){Feet=FVector(Q,Surface(Q.X,Q.Y));break;}}
   }
  }
 }
 float MX=0,MY=0;PC->GetInputMouseDelta(MX,MY);
 double DYaw=MX*.00225+Axis(EKeys::Right,EKeys::Left)*Dt*1.7;
 double Tilt=MY*.002+Axis(EKeys::Up,EKeys::Down)*Dt*1.28;
 const double A=Axis(EKeys::W,EKeys::S),S=Axis(EKeys::D,EKeys::A),L=Axis(EKeys::E,EKeys::Q);
 if(A||S||L||DYaw||Tilt)FrameID=-1;
 if(bCar)ViewYaw=(ViewYaw+DYaw)*exp(-(DYaw?0.:3.)*Dt);else Yaw+=DYaw;
 Pitch=FMath::Clamp(Pitch+Tilt,bCar?-.59:-1.53,bCar?.22:1.47);
 bool Button=bCar?PC->IsInputKeyDown(EKeys::SpaceBar):Hit(EKeys::SpaceBar);
 if(bYard){if(Button||Hit(EKeys::LeftMouseButton))Fire();Button=false;UpdateRange(Dt);}
 Simulate(Dt,A,S,L,PC->IsInputKeyDown(EKeys::LeftShift),Button);
 WorldTick(Dt);UpdateView(Dt);NetTick(Dt);
}
void AZStreetPawn::SmokeTest(){
 if(bPhoto){
  if(Time<10+TestStage*3)return;
  if(TestStage%2==0){
   switch(TestStage/2){
    case 0:if(bDistrict)DistrictView(7);else StartAt(0);break;
    case 1:StartAt(0);Pitch=.045;Yaw=2.858;Feet={137.,-285.,Surface(137,-285)};break;
    case 2:if(bDistrict)DistrictView(8);else StartAt(9);break;
    case 3:StartAt(0);Yaw=2.78;CarToggle();Simulate(.016f,0,0,0,false,false);bClean=false;break;
    case 4:StartAt(0);Feet={11.,-236.,Surface(11,-236)};Pitch=.081;Yaw=-2.175;bClean=true;break;
    case 5:StartAt(0);Feet={-116.,-212.,Surface(-116,-212)};Pitch=.04;Yaw=-2.82;bClean=true;break;
    case 6:StartAt(8);bClean=true;break;
    case 7:if(bDistrict){DistrictView(0);break;}[[fallthrough]];
    case 8:if(bDistrict){DistrictView(9);SunIndex=1;DistrictSun();break;}[[fallthrough]];
    case 9:if(bDistrict){StartAt(1);SunIndex=2;DistrictSun();break;}[[fallthrough]];
    default:UE_LOG(LogTemp,Display,TEXT("ZCITY PHOTO FINISH"));FPlatformMisc::RequestExit(false);return;
   }
  }else{
   FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/FString::Printf(TEXT("Route%d.png"),TestStage/2),false,false);
  }
  TestStage++;return;
 }
 if(TestStage==0){
  double H=Feet.Z;
  StartAt(0);auto From=Feet;
  for(int32 I=0;I<30;I++)Simulate(1.f/60,1,0,0,true,I==4);
  bool Walk=(Feet-From).Size()>1&&Jump>0;
  StartAt(0);Yaw=2.78;CarToggle();From=Feet;
  for(int32 I=0;I<100;I++)Simulate(1.f/60,1,0,0,false,false);
  double Travel=FVector::Dist2D(Feet,From);
  bool Drove=bCar&&Travel>2.;
  StartAt(9);bool Gate=!Blocked(Feet.X,Feet.Y);
  Survey(1);bool Air=bFlying&&AirH>40;
  int32 Hits=0;double Meters=0;
  for(int32 I=1;I<Route.Num();I++){
   auto A=Route[I-1],B=Route[I];if(A.X>160.53)continue;
   double Len=(B-A).Size();Meters+=Len;
   for(double S=0;S<Len;S+=.25){auto P=FMath::Lerp(A,B,S/Len);Hits+=int(Blocked(P.X,P.Y));}
  }
  UE_LOG(LogTemp,Display,TEXT("ZCITY MOVEMENT ground=%.2f walkjump=%d drive=%d distance=%.2f gate=%d air=%d route=%.1fm blocked=%d"),H,Walk,Drove,Travel,Gate,Air,Meters,Hits);
  if(!Room.IsEmpty()){StartAt(0);TestStage=3;return;}
  Yard(true);UpdateView(.016f);Fire();TestStage++;
 }else if(TestStage==1){
  UpdateRange(1./60);
  if(Released||Time>3){UE_LOG(LogTemp,Display,TEXT("ZCITY RANGE released=%d of %d"),Released,Bricks.Num());Yard(true);TestStage++;}
 }else if(TestStage==2||Time>6.){
  StartAt(0);UE_LOG(LogTemp,Display,TEXT("ZCITY COMPLETE peers=%d city=%d"),Friends.Num(),!bYard);FPlatformMisc::RequestExit(false);
 }
}
