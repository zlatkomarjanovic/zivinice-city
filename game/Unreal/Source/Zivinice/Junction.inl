{
    // Mapped corner of way 238647713. The doors and display layouts are estimates.
    const double CornerZ=Ground(3,-248);
    for(int Face=0;Face<2;Face++){
        const FVector2D Start=Face?FVector2D(11.59,-248.52):FVector2D(-5.21,-242.37);
        const FVector2D End=Face?FVector2D(7.05,-260.79):FVector2D(11.59,-248.52);
        const double Span=(End-Start).Size();
        const auto Along=(End-Start)/Span;
        const auto Out=Right2(Along);
        const double Heading=atan2(Along.Y,Along.X);
        auto Panel=[&](double U,double V,double BaseZ,double W,double Depth,double H,uint32 C){
            const auto P=Start+Along*U+Out*V;
            Box(P.X,P.Y,CornerZ+BaseZ,W,Depth,H,Heading,C);
        };
        const uint32 LightStone=0xece9df,Trim=0xd3d6ce,Metal=0x30383c;
        const uint32 Brand=Face?0x007748:0xb62435;
        Panel(Span*.5,.075,-.18,Span,.21,3.85,LightStone);
        Panel(Span*.5,.17,.03,Span,.12,.29,0x736e69);
        Panel(Span*.5,.22,3.55,Span+.28,.52,.12,Metal);
        Panel(Span*.5,.26,2.76,Span,.18,.78,Face?LightStone:Brand);
        Panel(Span*.5,.32,2.72,Span,.14,.058,Brand);
        auto LetterAt=Start+Along*(Span*.5)+Out*.417;
        Sign(LetterAt.X,LetterAt.Y,CornerZ+3.15,Heading,.56,Face?Brand:0xfffafa,Face?TEXT("APOTEKA   ADONIS"):TEXT("HT   ERONET"));
        int Bays=Face?7:10;
        const double Width=(Span-.34)/Bays;
        for(int I=0;I<Bays;I++){
            const double U=.17+(I+.5)*Width;
            const bool Door=I==(Face?1:5);
            Panel(U,.21,Door?.14:.31,Width-.06,.089,Door?2.56:2.39,I%3?0x354d59:0x486271);
            Panel(U,.27,2.19,Width,.055,.055,Trim);
            Panel(U,.27,1.05,Width-.07,.045,.082,Door?Trim:Brand);
            Panel(U-.5*Width,.255,.23,.071,.11,2.47,Trim);
            if(Door){
                Panel(U-.32*Width,.38,.93,.04,.05,.56,Trim);
                Panel(U,.51,-.04,Width+.08,.88,.205,0x958e81);
                Panel(U,.71,2.65,Width+.66,1.21,.095,Metal);
            }else if(I%3==0){
                Panel(U,.274,.7,.72,.044,1.18,LightStone);
                Panel(U,.302,1.64,.63,.03,.13,Brand);
                for(int J=0;J<4;J++)Panel(U-.04,.304,1.48-J*.11,.51-.045*J,.025,.026,Metal);
            }
        }
        if(Face){
            for(double H:{2.87,3.25})Panel(1.32,.58,H,.06,.76,.052,Metal);
            Panel(1.32,1.,2.76,.17,.32,.94,Brand);
            Panel(1.32,1.,3.07,.17,.97,.32,Brand);
            for(double WidthSign:{-.10,.10}){
                Panel(1.32+WidthSign,1.,2.86,.04,.12,.73,LightStone);
                Panel(1.32+WidthSign,1.,3.165,.04,.73,.12,LightStone);
            }
        }
    }
}
