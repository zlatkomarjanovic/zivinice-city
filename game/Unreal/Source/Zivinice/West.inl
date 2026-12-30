{
    // V04Garden overlays. Each run follows one mapped frontage from left to right.
    // All coordinates and dimensions are metres in the local city grid.
    const uint32 WTrim = 0xe9e6da, WSteel = 0x394042, WGlass = 0x486070;
    const uint32 WStone = 0xaca699, WWood = 0x885637;
    struct FWestRun
    {
        double X0, Y0, X1, Y1;
        int Bays, Levels;
        uint32 Plaster, Fascia;
    };
    const FWestRun WRuns[] = {
        // Oslobodjenja, north frontage towards the factory.
        {-28.83,-233.02,-11.51,-239.93, 3,5,0xd4c0a6,0x4d6552},
        {-54.80,-223.25,-38.14,-229.49, 3,0,0xe6d5bd,0x8e4039},
        {-72.72,-212.85,-64.48,-215.19, 1,0,0xe4daca,0x436055},
        {-113.53,-214.34,-103.12,-211.45, 2,5,0xc3b8a6,0x384856},
        {-156.75,-231.62,-118.97,-220.34, 7,5,0xd8cbb4,0x983d34},
        {-187.96,-240.92,-164.62,-234.19, 4,4,0xd6cac0,0x4c645a},
        {-200.09,-244.98,-191.99,-239.35, 1,0,0xe4d4bc,0x995835},
        // South frontage. The old police address occupies the short central block.
        {-99.89,-196.02,-123.98,-202.12, 4,4,0xc3bbb1,0x587481},
        {-76.47,-195.41,-94.22,-195.72, 3,0,0xd2c7b4,0x213c68},
        {-56.41,-196.33,-69.87,-195.62, 2,0,0xd9c9ab,0x478579},
        {-38.23,-202.80,-50.92,-198.06, 2,1,0xedddc4,0x873939},
        // Marsala Tita, both sides of the civic blocks.
        {-89.82,-345.32,-51.08,-337.91, 7,3,0xc3beb5,0x565c65},
        {-118.38,-355.25,-96.59,-350.40, 4,1,0xeeefe2,0x5b6748},
        {-187.33,-366.83,-160.11,-361.83, 5,5,0xccc0b3,0x7f4c37},
        {-33.36,-309.43,-70.62,-315.91, 7,5,0xd0c4ab,0x426471},
        {-96.40,-321.80,-113.27,-325.50, 3,1,0xd6bda4,0x9c4a3e},
        {-115.70,-328.63,-130.77,-331.77, 3,1,0xe4dad0,0x425467},
        {-134.31,-328.36,-152.87,-331.62, 3,0,0xd6cdb9,0x43604a},
        {-154.87,-334.45,-170.30,-337.36, 3,0,0xd6b5a4,0x775043},
        {-172.97,-335.76,-192.00,-339.32, 3,1,0xd8c6b3,0x543837},
        {-194.29,-341.77,-209.49,-344.99, 3,0,0xded4ba,0x4a6860}
    };
    int WIndex = -1;
    for (const FWestRun& WR : WRuns)
    {
        ++WIndex;
        const double WDX=WR.X1-WR.X0, WDY=WR.Y1-WR.Y0;
        const double WLen=FMath::Sqrt(WDX*WDX+WDY*WDY);
        const double WDir=FMath::Atan2(WDY,WDX);
        const double WU=WDX/WLen, WV=WDY/WLen;
        const double WBase=Ground((WR.X0+WR.X1)*.5,(WR.Y0+WR.Y1)*.5);
        const auto WPart=[&](double U,double V,double Height,double Width,double Depth,double Size,uint32 Color)
        {
            Box(WR.X0+WU*U-WV*V,WR.Y0+WV*U+WU*V,WBase+Height,Width,Depth,Size,WDir,Color);
        };
        const double WPitch=WLen/WR.Bays;
        const bool WCanopy=WR.Levels>1;
        const double WFront=WCanopy ? 1.34 : .89;
        WPart(WLen*.5,.115,-.37,WLen,.19,3.44,WR.Plaster);
        WPart(WLen*.5,.30,.08,WLen,.65,.13,WStone);
        WPart(WLen*.5,.14,2.99,WLen,.33,.11,WTrim);
        for (int WB=0; WB<WR.Bays; ++WB)
        {
            const double WC=(WB+.5)*WPitch;
            const double WLeft=WC-WPitch*.5;
            const bool WReverse=((WB+WIndex)&1)!=0;
            const double WSide=WReverse?-1.:1.;
            const double WDoor=WC+WSide*(WPitch*.5-.97);
            const uint32 WOutline=WReverse?WTrim:WSteel;
            // Small shop bays with shallow reveals, sills, handles and a lit transom.
            WPart(WC,.232,.24,WPitch-.34,.11,2.27,WOutline);
            WPart(WC-WSide*.72,.305,.48,WPitch-2.02,.055,1.89,WReverse?WGlass:0x344857);
            WPart(WC-WSide*.72,.373,.41,WPitch-1.92,.22,.095,WTrim);
            WPart(WC-WSide*.72,.36,.48,.052,.07,1.9,WOutline);
            WPart(WDoor,.323,.18,1.25,.1,2.29,WSteel);
            WPart(WDoor,.4,.32,1.05,.07,2.04,0x31424a);
            WPart(WDoor-WSide*.41,.467,.92,.038,.059,.48,0xc8b493);
            WPart(WC,.379,2.06,WPitch-.46,.06,.062,WOutline);
            WPart(WLeft+.1,.391,.16,.18,.32,2.53,WR.Plaster);
            WPart(WC,WFront*.5,2.57,WPitch-.038,WFront,.096,WR.Fascia);
            WPart(WC,WFront,2.44,WPitch-.034,.09,.34,WR.Fascia);
            WPart(WC,WFront+.054,2.47,WPitch-.05,.023,.028,WTrim);
            if (WR.Levels<=1 || WB%2==1)
            {
                WPart(WC-WSide*.82,.385,1.01,1.41,.05,.045,WStone);
                for (int WItem=0; WItem<3; ++WItem)
                    WPart(WC-WSide*.82+(WItem-1)*.36,.388,1.056,.23,.065,.19+.065*WItem,
                          WItem==0?0xede3c2:WItem==1?0xb69472:0x9cafb7);
            }
            if (WIndex==8 && WB==1)
                Sign(WR.X0+WU*WC-WV*(WFront+.075),WR.Y0+WV*WC+WU*(WFront+.075),WBase+2.62,WDir,.245,0xf5f6f6,TEXT("POLICIJA"));
        }
        // Apartment loggias, enclosed sections, laundry rails and wall-mounted condensers.
        if (WR.Levels>0)
        {
            const double WH=WR.Levels==1?3.10:3.07;
            WPart(WLen*.5,.048,3.12,WLen,.091,WH*WR.Levels,WR.Plaster);
            WPart(WLen*.5,.15,3.12+WH*WR.Levels,WLen+.15,.43,.15,0x535052);
            for (int WF=0; WF<WR.Levels; ++WF)
            {
                const double WZ=3.17+WH*WF;
                WPart(WLen*.5,.12,WZ,WLen,.24,.14,WStone);
                for (int WB=0; WB<WR.Bays; ++WB)
                {
                    const double WC=(WB+.5)*WPitch;
                    const bool WBalcony=WR.Levels>1 && (WB+WIndex)%3==1;
                    const uint32 WPane=(WB+WF)%4==0?0x84989d:(WB+2*WF)%3==0?0x647984:0x425564;
                    const double WWin=WPitch*.58;
                    WPart(WC,.152,WZ+.74,WWin+.19,.136,1.77,WTrim);
                    WPart(WC,.237,WZ+.835,WWin,.056,1.55,WPane);
                    WPart(WC-.125*WWin,.284,WZ+.82,.071,.052,1.59,WTrim);
                    WPart(WC,.255,WZ+.69,WWin+.21,.41,.072,WStone);
                    if (WBalcony)
                    {
                        const double WSpan=WPitch-.38;
                        WPart(WC,.68,WZ,WSpan,1.36,.16,WTrim);
                        WPart(WC,1.278,WZ+.17,WSpan,.13,.83,(WB+WF)%2?0x9b7256:0xc9c2b1);
                        WPart(WC,1.30,WZ+1.03,WSpan,.12,.073,WSteel);
                        WPart(WC-WSpan*.5,.73,WZ+.16,.1,1.25,1.02,WTrim);
                        WPart(WC+WSpan*.5,.73,WZ+.16,.1,1.25,1.02,WTrim);
                        if ((WIndex+WF)%4==0)
                        {
                            WPart(WC,1.26,WZ+1.11,WSpan,.13,1.71,WPane);
                            WPart(WC,1.35,WZ+1.11,.066,.07,1.73,WTrim);
                            WPart(WC,1.28,WZ+2.81,WSpan,.17,.095,WTrim);
                        }
                    }
                    else if ((WIndex+WB*2+WF)%5==2)
                    {
                        WPart(WC+WWin*.5+.43,.28,WZ+.69,.73,.46,.49,0xdad8c8);
                        WPart(WC+WWin*.5+.33,.52,WZ+.764,.41,.046,.35,0x858882);
                    }
                }
            }
        }
    }

    // Selected points in the verge outside mapped road widths and building footprints.
    struct FWestSite { double X,Y,Rot; int Kind; };
    const FWestSite WSites[]={
        {-187.73,-237.79,.279,2}, {-190.64,-227.49,.279,0},
        {-176.19,-234.52,.279,3}, {-164.64,-231.26,.279,0},
        {-153.09,-227.99,.279,1}, {-156,-217.69,.279,0},
        {-141.54,-224.72,.279,3}, {-130,-221.46,.279,2},
        {-132.91,-211.16,.279,0}, {-109.82,-204.63,.279,2},
        {-95.36,-211.66,.279,0}, {-64.5,-202.63,-.341,3},
        {-56.77,-216.74,-.341,2}, {-45.47,-220.76,-.341,1},
        {-41.88,-210.67,-.341,0}, {-34.16,-224.78,-.341,2},
        {-174.04,-353.26,.196,1}, {-176.16,-342.77,.196,0},
        {-164.39,-340.4,.196,3}, {-152.63,-338.03,.196,2},
        {-138.75,-346.15,.196,0}, {-126.99,-343.78,.196,3},
        {-103.46,-339.04,.196,0}, {-93.81,-326.18,.196,1},
        {-79.93,-334.29,.196,0}, {-68.17,-331.92,.196,2},
        {-58.52,-319.07,.196,3}
    };
    for (const FWestSite& WS:WSites)
    {
        const double WHeight=Ground(WS.X,WS.Y);
        const double WCo=FMath::Cos(WS.Rot), WSi=FMath::Sin(WS.Rot);
        const auto WProp=[&](double U,double V,double H,double L,double Dp,double T,uint32 Tint)
        {
            Box(WS.X+U*WCo-V*WSi, WS.Y+U*WSi+V*WCo, WHeight+H,L,Dp,T,WS.Rot,Tint);
        };
        if (WS.Kind==0)
        {
            // Planted beds with a low stone lip and an irregular street-tree crown.
            WProp(0,0,.06,1.7,1.02,.18,WStone);
            WProp(0,0,.238,1.53,.89,.024,0x57442e);
            WProp(0,0,.22,.265,.263,3.82,0x624c34);
            for (int WLeaf=0;WLeaf<7;++WLeaf)
            {
                const double WA=WS.X+WLeaf*2.4;
                Box(WS.X+FMath::Cos(WA)*.91, WS.Y+FMath::Sin(WA)*.89,
                    WHeight+3.+WLeaf*.32,1.68,.97+WLeaf*.088,1.56,WA,
                    WLeaf<2?0x415934:WLeaf<5?0x587640:0x758449);
            }
        }
        else if (WS.Kind==1)
        {
            WProp(-.71,0,.07,.105,.43,.45,WSteel);
            WProp(.71,0,.07,.105,.43,.45,WSteel);
            for (int WSlat=0;WSlat<4; ++WSlat)
                WProp(0,WSlat*.132-.2,.515,1.96,.116,.065,WWood);
            WProp(0,-.25,.59,1.96,.086,.37,WWood);
        }
        else if (WS.Kind==2)
        {
            WProp(0,0,.06,.2,.2,.64,WSteel);
            WProp(0,0,.61,.078,.082,4.87,0x374c49);
            WProp(0,0,5.35,1.02,.104,.12,0x32433f);
            for (double WSgn=-1.;WSgn<2.;WSgn+=2.)
            {
                WProp(WSgn*.46,0,5.46,.225,.225,.45,0xffefce);
                WProp(WSgn*.46,0,5.89,.325,.325,.085,WSteel);
            }
        }
        else
        {
            WProp(0,0,.05,1.79,.63,.45,0x9e816b);
            WProp(0,0,.48,1.84,.68,.071,WStone);
            for(int WPlant=0;WPlant<5;++WPlant)
            {
                WProp(WPlant*.34-.68,0,.55,.36,.5,.25+(WPlant%2)*.11,0x4a6635);
                WProp(WPlant*.34-.68,.12,.78+(WPlant%2)*.11,.17,.13,.09,WPlant%2?0xc84a54:0xe6ce99);
            }
        }
    }
    // Yellow and dark curb rhythm seen in grad1.jpg. Keep junctions open.
    const auto WKerb=[&](double AX,double AY,double BX,double BY,int Pieces)
    {
        const double DX=(BX-AX)/Pieces,DY=(BY-AY)/Pieces;
        for (int J=0;J<Pieces;++J)
        {
            const double PX=AX+(J+.5)*DX,PY=AY+(J+.5)*DY;
            Box(PX,PY,Ground(PX,PY)+.085,FMath::Sqrt(DX*DX+DY*DY)-.018,.17,.121,
                FMath::Atan2(DY,DX),J%2?0x52544f:0xe8b844);
        }
    };
    WKerb(-75.9,-332.56,-28.5,-321.32,52);
    WKerb(-70.3,-322.65,-32.5,-314.05,41);
    // Preserve the original Blender portal and leaf clearances. Extend the perimeter
    // from the guard booth along the old factory side, with a matching enamel plate.
    const double WRot=-2.1648, WCos=FMath::Cos(WRot), WSin=FMath::Sin(WRot);
    const auto WFence=[&](double U,double V,double H,double L,double Dp,double T,uint32 Tint)
    {
        const double Xp=-214.22+U*WCos-V*WSin,Yp=-202.36+U*WSin+V*WCos;
        Box(Xp,Yp,Ground(Xp,Yp)+H,L,Dp,T,WRot,Tint);
    };
    for(int WSpan=0;WSpan<8;++WSpan)
    {
        const double MidU=WSpan<4?-4.72-2.76*WSpan:16.81+(WSpan-4)*2.76;
        WFence(MidU,2.88,.11,2.76,.22,.3,WStone);
        WFence(MidU,2.88,1.87,2.76,.064,.087,0x93411d);
        WFence(MidU-1.344,2.88,.38,.098,.098,1.74,WSteel);
        for(int WBar=1;WBar<10;++WBar)
            WFence(MidU-1.38+.276*WBar,2.88,.38,.047,.056,1.5,0xb95426);
    }
    const double WPlateZ=Ground(-214.22,-202.36)+1.93;
    Box(-214.22-3.23*WSin,-202.36+3.23*WCos,WPlateZ-.25,2.24,.079,.5,WRot,0x164836);
    Sign(-214.22-3.30*WSin,-202.36+3.30*WCos,WPlateZ,WRot,.273,0xf1edd7,TEXT("KONJUH"));
}
