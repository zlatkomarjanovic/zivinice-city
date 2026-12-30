namespace {
void RemoveAvatar(USceneComponent* Root){
 if(!IsValid(Root))return;
 TArray<USceneComponent*> Pieces;Root->GetChildrenComponents(true,Pieces);
 for(int32 I=Pieces.Num()-1;I>=0;--I)if(IsValid(Pieces[I]))Pieces[I]->DestroyComponent();
 Root->DestroyComponent();
}
}
void AZStreetPawn::Disconnect(){
 if(Socket.IsValid()){
  Socket->OnMessage().Clear();Socket->OnConnected().Clear();Socket->OnClosed().Clear();Socket->OnConnectionError().Clear();
  Socket->Close();Socket.Reset();
 }
 for(auto& Pair:Friends){RemoveAvatar(Pair.Value.Body.Root);RemoveAvatar(Pair.Value.Car.Root);}
 Friends.Reset();Status.Empty();
}
void AZStreetPawn::Connect(){
 if(bYard)return;
 Disconnect();if(Room.IsEmpty())Room=TEXT("zivinice");
 if(Room.Len()<8||Room.Len()>32){Status=TEXT("Kôd mora imati 8 do 32 znaka.");return;}
 for(auto C:Room)if(!((C>='a'&&C<='z')||(C>='0'&&C<='9'))){Status=TEXT("Koristi slova i brojeve.");return;}
 TMap<FString,FString> Headers;Headers.Add(TEXT("Origin"),TEXT("http://127.0.0.1:8765"));
 Socket=FWebSocketsModule::Get().CreateWebSocket(TEXT("ws://127.0.0.1:8765/meet/")+Room,FString(),Headers);
 Status=TEXT("Povezivanje...");
 Socket->OnConnected().AddWeakLambda(this,[this](){Status=TEXT("Soba ")+Room;UE_LOG(LogTemp,Display,TEXT("ZCITY CONNECTED"));});
 Socket->OnConnectionError().AddWeakLambda(this,[this](const FString& Reason){Status=TEXT("Server nije dostupan. Pokreni npm start.");UE_LOG(LogTemp,Warning,TEXT("ZCITY socket %s"),*Reason);});
 Socket->OnClosed().AddWeakLambda(this,[this](int32,const FString&,bool){Status=TEXT("Veza prekinuta");});
 Socket->OnMessage().AddUObject(this,&AZStreetPawn::Receive);Socket->Connect();
}
void AZStreetPawn::Receive(const FString& Payload){
 if(Payload.Len()>1024)return;
 TSharedPtr<FJsonObject> O;auto Reader=TJsonReaderFactory<>::Create(Payload);
 if(!FJsonSerializer::Deserialize(Reader,O)||!O)return;
 FString Id,Who;bool Left=false,Driving=false;double X,Y,H;
 if(!O->TryGetStringField(TEXT("id"),Id))return;
 if(O->TryGetBoolField(TEXT("left"),Left)&&Left){if(auto* N=Friends.Find(Id))N->Seen=-100;return;}
 if(!O->TryGetStringField(TEXT("name"),Who)||!O->TryGetNumberField(TEXT("x"),X)||!O->TryGetNumberField(TEXT("z"),Y)||!O->TryGetNumberField(TEXT("yaw"),H)||!O->TryGetBoolField(TEXT("drive"),Driving))return;
 auto& Peer=Friends.FindOrAdd(Id);Peer.Name=Who.Left(20);Peer.Target=FVector(X,Y,Surface(X,Y));Peer.Yaw=H-UE_DOUBLE_PI*.5;Peer.Seen=Time;Peer.bDrive=Driving;
 if(!Peer.Body.Root){
  Peer.Body=Person(0x36a295);Peer.Car.Root=Group();Sedan(Peer.Car.Root,0xcd7844);
  Peer.Body.Root->SetWorldLocation(Peer.Target*100);Peer.Car.Root->SetWorldLocation(Peer.Target*100);
  UE_LOG(LogTemp,Display,TEXT("ZCITY PEER"));
 }
}
void AZStreetPawn::NetTick(float Dt){
 if(!Socket.IsValid())return;
 if(Socket->IsConnected()&&Time>=NextSend){
  NextSend=Time+.105;
  auto Obj=MakeShared<FJsonObject>();Obj->SetStringField(TEXT("name"),Nickname.Left(20));
  Obj->SetNumberField(TEXT("x"),Feet.X);Obj->SetNumberField(TEXT("z"),Feet.Y);
  Obj->SetNumberField(TEXT("yaw"),Yaw+UE_DOUBLE_PI*.5);Obj->SetBoolField(TEXT("drive"),bCar);
  FString Data;auto Writer=TJsonWriterFactory<TCHAR,TCondensedJsonPrintPolicy<TCHAR>>::Create(&Data);
  FJsonSerializer::Serialize(Obj,Writer);Socket->Send(Data);
 }
 for(auto It=Friends.CreateIterator();It;++It){
  auto& Peer=It.Value();
  if(Time-Peer.Seen>6){
   RemoveAvatar(Peer.Body.Root);RemoveAvatar(Peer.Car.Root);
   It.RemoveCurrent();continue;
  }
  Peer.Body.Root->SetVisibility(!Peer.bDrive,true);Peer.Car.Root->SetVisibility(Peer.bDrive,true);
  auto* Root=Peer.bDrive?Peer.Car.Root:Peer.Body.Root;
  auto P=Root->GetComponentLocation();auto T=Peer.Target*100;
  if(!Peer.bDrive)Pose(Peer.Body,(P-T).Size()>3?Time*6:0.);
  Root->SetWorldLocationAndRotation((P-T).Size()>900?T:FMath::VInterpTo(P,T,Dt,12),Ang(Peer.Yaw));
 }
}
