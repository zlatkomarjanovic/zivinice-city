void AZTownHUD::DrawHUD(){
 Super::DrawHUD();
 auto* P=Cast<AZStreetPawn>(GetOwningPawn());if(!P||!Canvas)return;
 const float S=FMath::Clamp(Canvas->SizeY/850.f,.78f,1.65f),W=Canvas->SizeX/S,H=Canvas->SizeY/S;
 const FLinearColor Paper(.96f,.985f,.98f),Mint(.66f,.96f,.28f),Dark(.009f,.022f,.028f,.91f),Muted(.55f,.68f,.7f);
 auto Text=[&](const FString& T,float X,float Y,FLinearColor C,float Size=1.f){DrawText(T,C,X*S,Y*S,GEngine->GetMediumFont(),S*Size);};
 auto Rect=[&](float X,float Y,float A,float B,FLinearColor C){DrawRect(C,X*S,Y*S,A*S,B*S);};
 if(!P->bReady){Text(TEXT("Nedostaju podaci grada / StreetData"),25,25,Paper);return;}
 if(P->bRoom){
  Rect(W/2-230,H/2-84,460,168,Dark);Text(TEXT("LOKALNA SOBA"),W/2-204,H/2-60,Mint,1.1f);
  Text(P->Room.IsEmpty()?TEXT("zivinice"):P->Room,W/2-204,H/2-29,Paper,1.4f);
  Text(TEXT("8 do 32 slova ili broja   /   Enter za ulazak"),W/2-204,H/2+18,Muted);
  Text(P->Nickname+TEXT("    /    Esc za povratak"),W/2-204,H/2+44,Paper);return;
 }
 if(P->bClean&&!P->bMap&&!P->bInfo)return;
 if(P->bYard){
  Rect(24,22,380,81,Dark);Text(TEXT("POLIGON     /     SOLO"),42,35,Mint,1.08f);
  Text(FString::Printf(TEXT("Odvojeni blokovi   %d / 400"),P->Released),42,67,Paper);
  Rect(W*.5-8,H*.5-1,16,2,Paper);Rect(W*.5-1,H*.5-8,2,16,Paper);
  Text(TEXT("Klik  Projektil      R  Obnovi      Y  Grad"),32,H-56,Paper);return;
 }
 const FVector2D Here(P->Feet.X,P->Feet.Y);
 int32 Id;FVector2D Snap;double Dist=P->Nearest(Here,Id,Snap);
 FString Street=Dist<25&&!P->Streets[Id].Name.IsEmpty()?P->Streets[Id].Name:TEXT("Živinice");
 const bool Full=P->bMap;
 Rect(22,22,272,78,Dark);
 Text(TEXT("ŽIVINICE    /    ")+FString(P->bCar?TEXT("VOŽNJA"):P->bFlying?TEXT("LET"):TEXT("ŠETNJA")),40,35,Mint);
 Text(Street,40,57,Paper,1.35f);
 if(!P->Status.IsEmpty()){Rect(W-340,22,318,53,Dark);Text(P->Status.Left(38),W-326,31,Paper);Text(FString::Printf(TEXT("Igrači u blizini   %d"),P->Friends.Num()),W-326,52,Mint,.87f);}
 if(P->bCar){
  Rect(W-220,H-131,197,106,Dark);
  Text(FString::Printf(TEXT("%03d  km/h"),FMath::RoundToInt(FMath::Abs(P->Car.Speed)*3.6)),W-201,H-113,Paper,1.65f);
  FString Gear=P->Car.Gear<0?TEXT("R"):FString::FromInt(P->Car.Gear);
  Text(Gear+TEXT("    /    ")+(P->Car.bDrifting?TEXT("DRIFT"):P->Car.bBraking?TEXT("KOČENJE"):P->Car.bOnRoad?TEXT("ASFALT"):TEXT("VAN CESTE")),W-201,H-70,Mint);
 }
 const float A=Full?W-420:217,B=Full?H-184:158,X=Full?364:22,Y=Full?118:H-B-51;
 const int32 Pick=P->Found.IsValidIndex(P->Selection)?P->Found[P->Selection]:-1;
 const auto Center=Full&&Pick>=0?P->Places[Pick].P:Here;
 const double Zoom=Full?FMath::Min(A/850.,B/560.):.68;
 auto Point=[&](FVector2D V){return (V-Center)*Zoom+FVector2D(X+.5*A,Y+.5*B);};
 auto In=[&](FVector2D V){return V.X>=X&&V.Y>=Y&&V.X<X+A&&V.Y<Y+B;};
 auto Segment5=[&](FVector2D U,FVector2D V,FLinearColor C,float Width){
  auto Delta=V-U;double Lo=0,Hi=1;
  auto Edge=[&](double V0,double DV,double Min,double Max){if(FMath::Abs(DV)<.0001)return V0>=Min&&V0<=Max;double L=(Min-V0)/DV,R=(Max-V0)/DV;if(L>R)Swap(L,R);Lo=FMath::Max(L,Lo);Hi=FMath::Min(R,Hi);return Lo<=Hi;};
  if(!Edge(U.X,Delta.X,X+2,X+A-2)||!Edge(U.Y,Delta.Y,Y+2,Y+B-2))return;
  V=U+Delta*Hi;U+=Delta*Lo;DrawLine(U.X*S,U.Y*S,V.X*S,V.Y*S,C,Width*S);
 };
 Rect(X-5,Y-5,A+10,B+10,Dark);Rect(X,Y,A,B,FLinearColor(.026f,.064f,.071f,.95f));
 for(const auto& Road:P->Streets){
  if(Road.Half<=0&&!Full)continue;
  auto U=Point(Road.A),V=Point(Road.B);
  if(!In(U)&&!In(V)&&(U-V).SizeSquared()<1)continue;
  Segment5(U,V,Road.Name==TEXT("Oslobođenja")?Mint:Road.Half<0?FLinearColor(.08f,.14f,.16f):FLinearColor(.26f,.37f,.39f),FMath::Clamp(float(2*Road.Half*Zoom),1.f,7.f));
 }
 for(int32 J=0;J<14;J++){auto Q=Point(P->Places[J].P);if(In(Q)){Rect(Q.X-3,Q.Y-3,6,6,Mint);if(Full&&Q.X+135<X+A)Text(P->Places[J].Name,Q.X+6,Q.Y-9,Paper,.85f);}}
 auto Me=Point(Here);
 if(In(Me)){Rect(Me.X-4,Me.Y-4,8,8,Paper);Segment5(Me,Me+Dir2(P->Yaw)*15,Paper,3);}
 for(auto& Pair:P->Friends){auto Q=Point({Pair.Value.Target.X,Pair.Value.Target.Y});if(In(Q)){Rect(Q.X-4,Q.Y-4,8,8,FLinearColor(.18f,.74f,.99f));Text(Pair.Value.Name,Q.X+5,Q.Y,Paper);}}
 Text(TEXT("N"),X+A-20,Y+5,Mint);
 if(Full){
  Rect(22,113,318,B+10,Dark);
  Text(P->Search.IsEmpty()?TEXT("Upiši ulicu, radnju ili mjesto"):TEXT("> ")+P->Search,39,129,Mint);
  int32 Rows=FMath::Max(2,int32((B-96)/31)),First=FMath::Max(0,P->Selection-Rows/2);
  for(int32 J=First;J<FMath::Min(P->Found.Num(),First+Rows);++J){
   float Top=166+(J-First)*31;bool Active=J==P->Selection;
   if(Active)Rect(34,Top-5,292,29,Mint);
   Text(P->Places[P->Found[J]].Name.Left(31),44,Top,Active?Dark:Paper);
  }
  Text(TEXT("Strelice    Enter  Idi    Esc  Zatvori"),38,Y+B-28,Muted,.94f);
  if(Pick>=0){Rect(X+A/2-6,Y+B/2-6,12,12,Mint);Text(P->Places[Pick].Name,X+18,Y+12,Mint,1.18f);}
 }else if(P->bInfo){
  Rect(W*.5-256,H*.5-192,512,384,Dark);
  const TCHAR* Help[]={TEXT("ŽIVINICE    /    KONTROLE"),TEXT("WASD  Kretanje    Miš  Pogled    Shift  Trčanje"),TEXT("Space  Skok ili ručna kočnica    C  Auto"),TEXT("F  Let     E / Q  Visina     B  Objektiv"),TEXT("1  Centar     2  Uprava     3  Konjuh     4  Kugla"),TEXT("5 / 6  Pozicije drona     M  Karta i pretraga"),TEXT("J  Uđi ili izađi iz sobe    G  Pronađi prijatelja"),TEXT("Y  Poligon     H  Sakrij prikaz     R  Povratak"),TEXT("F1  Zatvori pomoć    Alt + F4  Izlaz")};
  for(int I=0;I<9;++I)Text(Help[I],W*.5-231,H*.5-166+I*38,I?Paper:Mint,1.06f);
 }else{
  if(P->bDistrict){
   Rect(261,H-132,457,35,Dark);
   Text(TEXT("7  Ulaz    8  Monte    9  Bulevar    0  Džamija    T  Sunce"),276,H-124,Paper,.95f);
  }
  Rect(261,H-94,365,43,Dark);Text(TEXT("M  Karta     C  Auto     F  Let     F1  Pomoć"),276,H-82,Paper);
 }
 Text(TEXT("© OpenStreetMap contributors   /   Microsoft   /   Copernicus"),24,H-31,Muted,.75f);
}
