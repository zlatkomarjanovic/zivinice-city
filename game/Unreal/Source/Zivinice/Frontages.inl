{
    // Local frames match centre.py and landmarks.py. XY in metres, +V faces the walk.
    constexpr double FtArc = -1.1393981633974483;
    constexpr double FtAxis = -0.354;
    constexpr uint32 FtZinc=0xB8C1C1, FtWhite=0xECECE6, FtInk=0x253334, FtOak=0x95633D;
    constexpr uint32 FtCream=0xFFE7A7, FtLinen=0xF8F1DC, FtStone=0x9E9A8F, FtTeal=0x175347;
    constexpr uint32 FtBlue=0x19447B, FtIvory=0xD7DBD1, FtBrass=0xC09D63;
    const double FtLevel=Ground(115.63,-305.72);
    double FtX=115.63, FtY=-305.72, FtZ=FtLevel, FtYaw=FtArc;
    auto FtFrame=[&](double Px, double Py, double Pz, double R) {
        FtX=Px; FtY=Py; FtZ=Pz; FtYaw=R;
    };
    auto FtEast=[&](double U,double V){ return FtX+U*FMath::Cos(FtYaw)-V*FMath::Sin(FtYaw); };
    auto FtSouth=[&](double U,double V){ return FtY+U*FMath::Sin(FtYaw)+V*FMath::Cos(FtYaw); };
    auto FtPart=[&](double U,double V,double H,double W,double D,double Rise,uint32 Tone,double R=0.0) {
        Box(FtEast(U,V),FtSouth(U,V),FtZ+H,W,D,Rise,FtYaw+R,Tone);
    };
    auto FtLabel=[&](double U,double V,double H,double Size,uint32 Tone,const TCHAR* Words) {
        Sign(FtEast(U,V),FtSouth(U,V),FtZ+H,FtYaw,Size,Tone,Words);
    };
    // Each shop leaf follows a separate chord of the existing 32-segment curve.
    // Retain the textured vitrine behind the new thresholds, frames and handles.
    auto FtCurve=[](double U){return 14.18-.047*U*U;};
    for(int FtI=-16;FtI<16;++FtI){
        const double FtU=FtI+.5;
        const double FtV=.5*(FtCurve(FtI)+FtCurve(FtI+1));
        const double FtSlope=FtCurve(FtI+1)-FtCurve(FtI);
        const double FtWidth=FMath::Sqrt(1.0+FtSlope*FtSlope);
        const bool FtDoor=(FtI+17)%4==0;
        const uint32 FtFrameColor=(FtI<0 ? FtInk : FtZinc);
        FtFrame(115.63,-305.72,FtLevel,FtArc);
        FtFrame(FtEast(FtU,FtV),FtSouth(FtU,FtV),FtLevel,FtArc+FMath::Atan(FtSlope));
        FtPart(-FtWidth*.5,.055,.35,.058,.087,2.96,FtFrameColor);
        FtPart(0,.058,2.49,FtWidth,.076,.081,FtFrameColor);
        FtPart(0,.061,2.58,FtWidth,.048,.034,FtIvory);
        FtPart(0,.055,3.19,FtWidth,.074,.095,FtInk);
        FtPart(0,.077,.35,FtWidth,.11,.081,FtZinc);
        FtPart(0,.052,.444,FtWidth,.066,.054,FtInk);
        if(FtDoor){
            FtPart(0,.14,.29,FtWidth,.31,.086,FtStone);
            FtPart(FtWidth*.5-.035,.076,.41,.068,.091,2.09,FtFrameColor);
            FtPart(.29,.138,1.094,.035,.034,.51,FtZinc);
            for(int FtJ=0;FtJ<2;++FtJ)
                FtPart(.29,.101,1.104+.47*FtJ,.039,.072,.033,FtZinc);
        }else{
            FtPart(0,.039,.556,FtWidth*.94,.045,.081,FtFrameColor);
            FtPart(0,.042,1.08,FtWidth*.92,.025,.034,FtIvory);
        }
        if((FtI+16)%2==0){
            FtPart(0,.43,3.251,.58,.198,.066,FtInk);
            FtPart(0,.43,3.232,.52,.142,.022,FtCream);
        }
    }
    FtFrame(115.63,-305.72,FtLevel,FtArc);
    // Roll-out canopy edge, scalloped valance and paired fabric seams.
    for(int FtI=-7;FtI<1;++FtI){
        const double FtR=FMath::Atan(FtCurve(FtI+1)-FtCurve(FtI));
        for(int FtJ=0;FtJ<5;++FtJ){
            const double FtT=(FtJ+.5)*.2;
            const double FtU=FtI+FtT;
            const double FtV=FtCurve(FtI)*(1.0-FtT)+FtCurve(FtI+1)*FtT+4.32;
            FtPart(FtU,FtV,2.49,.196/FMath::Cos(FtR),.037,.055,FtTeal,FtR);
            FtPart(FtU,FtV,2.458,.127/FMath::Cos(FtR),.034,.037,FtTeal,FtR);
        }
        FtPart(FtI,FtCurve(FtI)+4.287,2.67,.038,.082,.118,FtWhite,FtR);
        FtPart(FtI,FtCurve(FtI)+2.71,2.705,.034,3.02,.043,FtIvory);
    }
    // Round café tables and chairs are part of the imported scene. Add settings.
    for(int FtI=0;FtI<3;++FtI){
        const double FtU=FtI==0 ? -5.81 : (FtI==1 ? -3.47 : -1.14);
        const double FtV=FtCurve(FtU)+2.45;
        FtPart(FtU,FtV,1.049,.106,.108,.152,FtLinen);
        FtPart(FtU,FtV,1.198,.085,.071,.071,0x33643B);
        for(int FtS=-1;FtS<=1;FtS+=2){
            FtPart(FtU+FtS*.234,FtV,1.049,.131,.13,.011,FtWhite);
            FtPart(FtU+FtS*.234,FtV,1.06,.081,.081,.075,FtLinen);
            FtPart(FtU+FtS*.234,FtV,1.136,.067,.067,.004,0x452E22);
            FtPart(FtU+FtS*.68,FtV,.772,.4,.389,.048,0x29433B);
            for(int FtJ=0;FtJ<3;++FtJ)
                FtPart(FtU+FtS*.923,FtV,.838+.129*FtJ,.023,.412,.039,0x684631);
        }
    }
    // The photographed cobalt kiosk, glazed frames and small counter display.
    FtFrame(FtEast(3.72,21.42),FtSouth(3.72,21.42),FtLevel,FtArc);
    FtZ=Ground(FtX,FtY)+.14;
    for(int FtS=-1;FtS<=1;FtS+=2){
        for(int FtJ=-7;FtJ<8;++FtJ)
            FtPart(.208*FtJ,1.201*FtS,.17,.015,.026,.816,FtZinc);
        FtPart(0,1.296*FtS,2.735,3.46,.033,.04,FtWhite);
        FtPart(0,1.271*FtS,1.064,3.26,.219,.038,FtInk);
        FtPart(0,1.169*FtS,2.137,3.16,.044,.068,FtWhite);
        for(int FtJ=0;FtJ<2;++FtJ){
            const double FtV=FtJ==0 ? -.533 : .533;
            FtPart(1.619*FtS,FtV,.597,.062,.974,1.493,FtWhite);
            FtPart(1.657*FtS,FtV,.677,.027,.842,1.34,FtBlue);
            FtPart(1.677*FtS,FtV,.921,.022,.79,1.03,FtLinen);
            FtPart(1.692*FtS,FtV,1.611,.016,.571,.205,FtJ==0?0xBA743E:FtTeal);
            for(int FtK=0;FtK<3;++FtK)
                FtPart(1.692*FtS,FtV,1.19+.114*FtK,.018,.615-.061*FtK,.038,FtStone);
        }
    }
    for(int FtI=0;FtI<14;++FtI){
        const double FtU=-1.39+.213*FtI;
        FtPart(FtU,1.19,1.109,.184,.074,.263+.021*(FtI%3),
               FtI%3==0?0xB44F3D:(FtI%3==1?FtBlue:FtIvory));
        FtPart(FtU,1.235,1.293,.167,.017,.047,FtLinen);
    }
    // Pressed-aluminium glazing on the red-roofed street wing.
    FtFrame(115.63,-305.72,FtLevel,FtAxis);
    for(int FtI=0;FtI<7;++FtI){
        const double FtU=-32.69+3.08*FtI;
        FtPart(FtU,14.164,.53,2.96,.073,.127,FtInk);
        FtPart(FtU,14.184,2.529,2.98,.095,.078,FtWhite);
        FtPart(FtU,14.223,6.011,3.068,.139,.134,FtWhite);
        FtPart(FtU,14.203,3.458,3.08,.143,.107,FtIvory);
        for(int FtS=-1;FtS<=1;FtS+=2){
            FtPart(FtU+FtS*.509,14.162,.55,.058,.091,2.64,FtZinc);
            FtPart(FtU+FtS*.044,14.232,1.195,.033,.036,.433,FtZinc);
            FtPart(FtU+FtS*.811,14.19,3.561,.048,.077,2.49,FtWhite);
        }
        FtPart(FtU,14.309,6.205,3.08,.254,.105,FtInk);
        FtPart(FtU,14.309,6.172,1.21,.116,.034,FtCream);
        if(FtI==0||FtI==6)
            FtPart(FtU+(FtI==0?-1.46:1.46),14.284,.134,.098,.109,6.14,FtZinc);
    }
    // Glazed continuation of the low annex along the park side of Oslobodjenja.
    FtFrame(79.52,-277.29,Ground(77.676,-283.964),-.33325);
    for(int FtI=-2;FtI<=2;++FtI){
        const double FtU=3.256*FtI;
        FtPart(FtU,.149,.311,3.233,.145,.113,FtStone);
        FtPart(FtU,.151,2.177,3.235,.089,.073,FtInk);
        FtPart(FtU,1.359,2.481,3.251,.16,.282,FtInk);
        FtPart(FtU,1.457,2.527,3.225,.062,.192,FtTeal);
        FtPart(FtU,1.485,2.482,3.232,.063,.036,FtZinc);
        FtPart(FtU,1.104,2.432,1.018,.204,.071,FtCream);
        for(int FtJ=-1;FtJ<=1;++FtJ){
            const double FtLeaf=FtU+FtJ*1.078;
            FtPart(FtLeaf+.527,.143,.389,.067,.067,2.09,FtZinc);
            FtPart(FtLeaf,.136,.894,1.025,.042,.07,FtIvory);
            FtPart(FtLeaf,.132,3.431,.981,.043,2.321,(FtJ+FtI)%2==0?0x3D5866:0x3B515E);
            FtPart(FtLeaf,.169,5.267,1.041,.05,.05,FtZinc);
            FtPart(FtLeaf+.528,.151,3.37,.063,.082,2.48,FtWhite);
        }
        FtPart(FtU,.155,3.32,3.245,.191,.113,FtIvory);
        FtPart(FtU,.16,5.79,3.245,.212,.139,FtIvory);
        if(FtI==-1||FtI==2){
            FtPart(FtU,1.249,.116,.103,.108,2.364,FtInk);
            FtPart(FtU,1.249,.119,.176,.171,.231,FtStone);
        }
    }
    // Small groups of flowering plants within the existing planter rims.
    for(int FtI=0;FtI<4;++FtI){
        const double FtU=FtI==0?-13.9:(FtI==1?-9.69:(FtI==2?-7.7:10.7));
        const double FtV=FtI==0?10.0:(FtI==1?14.2:(FtI==2?16.3:12.3));
        FtFrame(115.63,-305.72,FtLevel,FtArc);
        FtFrame(FtEast(FtU,FtV),FtSouth(FtU,FtV),FtLevel,FtArc+.37);
        FtZ=Ground(FtX,FtY)+.09;
        FtPart(0,.547,.31,2.61,.073,.092,FtStone);
        FtPart(0,.579,.403,2.64,.09,.045,FtIvory);
        for(int FtK=-6;FtK<=6;++FtK){
            const double FtExtra=.027*(FtK*FtK%4);
            FtPart(.181*FtK,.443,.445,.154,.152,.129+FtExtra,0x45613A,.14*FtK);
            FtPart(.181*FtK,.47,.57+FtExtra,.078,.066,.054,
                (FtK+FtI)%3==0?0xF1CCC4:0xB64852,.19*FtK);
        }
    }
    // West elevation of way 944704830 near the mapped Živinice branch.
    // Match the seven-panel front to the actual edge. No ATM or hours assumed.
    FtFrame(16.765,-275.39,Ground(36.29,-271.23),1.2361);
    FtPart(-.72,1.351,2.494,8.12,.211,.71,0x483054);
    FtPart(-.72,1.368,3.207,8.22,.29,.056,FtZinc);
    FtPart(-.72,1.449,2.453,8.11,.044,.043,FtIvory);
    FtLabel(-.72,1.479,2.838,.401,FtWhite,TEXT("ASA Banka"));
    for(int FtI=-3;FtI<=3;++FtI){
        const double FtU=-.72+1.103*FtI;
        FtPart(FtU,.117,.27,1.084,.07,2.21,FtInk);
        FtPart(FtU,.166,.373,1.021,.049,2.037,FtI==0?0x263A43:0x46616B);
        FtPart(FtU,.206,1.041,1.05,.022,.143,FtIvory);
        FtPart(FtU,.208,1.241,1.05,.021,.042,FtIvory);
        FtPart(FtU+.551,.16,.23,.061,.133,2.29,FtZinc);
        FtPart(FtU,.875,2.726,.72,.201,.06,FtWhite);
        if(FtI==0)FtPart(FtU+.352,.245,.858,.034,.061,.821,FtZinc);
    }

    // Slatted furniture set into the existing paved areas around the park.
    auto FtSeat=[&](double Px,double Py,double R){
        FtFrame(Px,Py,Ground(Px,Py)+.101,R);
        for(int FtS=-1;FtS<=1;FtS+=2){
            FtPart(.775*FtS,0,0,.132,.493,.073,FtInk);
            FtPart(.775*FtS,-.19,.056,.066,.082,.844,FtInk);
            FtPart(.775*FtS,.173,.056,.066,.082,.374,FtInk);
            FtPart(.775*FtS,0,.365,.081,.461,.089,FtInk);
        }
        for(int FtJ=0;FtJ<5;++FtJ)FtPart(0,-.16+.1*FtJ,.434,2.02,.087,.054,FtOak);
        for(int FtJ=0;FtJ<3;++FtJ)FtPart(0,-.124,.576+.117*FtJ,2.021,.064,.089,FtOak);
        for(int FtS=-1;FtS<=1;FtS+=2)
            for(int FtJ=0;FtJ<3;++FtJ)
                FtPart(.775*FtS,-.087,.604+.117*FtJ,.021,.017,.021,FtZinc);
    };
    FtSeat(76.0,-296.8,2.807);
    FtSeat(68.1,-293.9,2.807);
    FtSeat(57.6,-302.4,-.35);
    FtSeat(46.1,-298.6,-.35);
    FtSeat(25.8,-295.3,-.35);
    FtSeat(17.2,-302.3,2.82);

    // Fluted dark double-arm promenade lanterns. Pale inserts are lit by the scene.
    auto FtLantern=[&](double Px,double Py,double R){
        FtFrame(Px,Py,Ground(Px,Py)+.087,R);
        FtPart(0,0,0,.315,.315,.148,FtInk);
        FtPart(0,0,.142,.217,.217,.642,FtInk);
        FtPart(0,0,.775,.107,.107,3.19,FtInk);
        for(int FtJ=0;FtJ<3;++FtJ)FtPart(0,0,.72+1.51*FtJ,.178,.176,.065,FtBrass);
        FtPart(0,0,3.621,1.324,.077,.083,FtInk);
        for(int FtS=-1;FtS<=1;FtS+=2){
            const double FtU=FtS*.604;
            FtPart(FtU,0,3.565,.094,.094,.283,FtInk);
            FtPart(FtU,0,3.815,.304,.304,.089,FtInk);
            FtPart(FtU,0,3.891,.225,.225,.333,FtCream);
            FtPart(FtU,0,4.215,.374,.374,.078,FtInk);
            FtPart(FtU,0,4.291,.248,.248,.066,FtInk);
            FtPart(FtU,0,4.349,.061,.061,.118,FtBrass);
            for(int FtK=0;FtK<4;++FtK)
                FtPart(FtU+(FtK%2==0?-.119:.119),FtK<2?-.119:.119,3.88,.021,.021,.337,FtInk);
        }
    };
    FtLantern(79.7,-297.95,-.35);
    FtLantern(60.34,-291.83,-.35);
    FtLantern(46.71,-281.42,-.35);
    FtLantern(22.17,-296.04,-.35);
    FtLantern(10.58,-300.9,-.35);

    // Add the paired grilles, reveals, openable centre lights, handles and
    // silver cover strips to the existing geometry of the civic offices.
    FtFrame(-2.18,-335.3,Ground(-2,-335),1.24);
    for(int FtS=-1;FtS<=1;FtS+=2){
        for(int FtI=0;FtI<6;++FtI){
            const double FtU=FtS*(6.75+3.91*FtI);
            for(int FtJ=0;FtJ<3;++FtJ){
                const double FtH=.91+3.31*FtJ;
                FtPart(FtU,.242,FtH-.046,2.481,.289,.089,FtWhite);
                FtPart(FtU,.347,FtH-.081,2.471,.042,.044,FtStone);
                FtPart(FtU,.222,FtH+1.705,2.343,.155,.088,FtWhite);
                for(int FtK=-1;FtK<=1;FtK+=2)
                    FtPart(FtU+FtK*1.135,.22,FtH,.078,.109,1.753,FtWhite);
                FtPart(FtU-.448,.251,FtH+.06,.056,.067,1.63,FtWhite);
                if((FtI+FtJ*2+(FtS==1?1:0))%5==0)
                    for(int FtK=0;FtK<6;++FtK)
                        FtPart(FtU,.283,FtH+1.61-.062*FtK,2.159,.033,.053,FtIvory);
            }
        }
        for(int FtJ=0;FtJ<2;++FtJ){
            const double FtH=3.34+3.29*FtJ;
            FtPart(16.6*FtS,1.38,FtH-.046,23.61,.084,.117,FtZinc);
            FtPart(16.6*FtS,1.337,FtH+.364,23.36,.038,.041,FtWhite);
            for(int FtK=0;FtK<7;++FtK){
                const double FtU=FtS*(5.12+3.848*FtK);
                FtPart(FtU,1.323,FtH+.185,.061,.072,.994,FtWhite);
                FtPart(FtU,1.319,FtH+1.081,.092,.091,.08,FtWhite);
            }
        }
        FtPart(FtS*28.22,.316,.157,.117,.149,9.994,FtZinc);
        for(int FtI=0;FtI<5;++FtI)
            FtPart(FtS*28.22,.397,.65+2.201*FtI,.142,.038,.057,FtInk);
    }
    for(int FtI=-4;FtI<=4;++FtI){
        FtPart(FtI*1.047,2.027,3.502,.047,.089,8.322,FtZinc);
        FtPart(FtI*.907,2.511,3.31,.059,1.657,.087,FtZinc);
        if(FtI%2==0)FtPart(FtI*.907,2.883,3.115,.41,.237,.056,FtCream);
    }
    FtPart(0,3.394,3.154,9.03,.101,.245,FtZinc);
    FtPart(0,2.07,2.607,5.282,.188,.512,FtBlue);
    FtLabel(0,2.193,2.865,.257,FtWhite,TEXT("GRAD \u017dIVINICE"));
    FtPart(0,2.061,.584,3.931,.154,2.019,FtInk);
    for(int FtI=0;FtI<4;++FtI){
        const double FtU=(FtI-1.5)*.963;
        FtPart(FtU,2.168,.637,.933,.09,1.92,0x315874);
        FtPart(FtU,2.218,1.462,.921,.027,.067,FtWhite);
        FtPart(FtU-.455,2.227,.61,.052,.054,1.96,FtZinc);
        if(FtI==1||FtI==2)FtPart(FtU*.301,2.291,1.123,.046,.059,.729,FtZinc);
    }
    FtPart(-4.139,2.067,1.41,1.061,.064,.657,FtBlue);
    FtLabel(-4.139,2.122,1.817,.092,FtWhite,TEXT("GRADSKA"));
    FtLabel(-4.139,2.122,1.638,.092,FtWhite,TEXT("UPRAVA"));
    FtPart(4.156,2.089,1.571,.41,.079,.411,FtBlue);
    FtLabel(4.156,2.145,1.769,.176,FtWhite,TEXT("28"));
}
