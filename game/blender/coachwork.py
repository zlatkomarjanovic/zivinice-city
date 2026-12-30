"""Hand-authored body stations. Proportions are estimates, not factory CAD.
Each row: end of rear deck, roof rise, roof crest, windscreen upper and lower,
nose height, glass taper, shoulder projection and bumper corner exponent.
Longitudinal values are fractions of overall length from rear to front.
"""
from math import sin,pi,exp
LINES={
 'golf2': (.055,.143,.34,.623,.738,.526,.22,.009,5.8),
 'golf4': (.047,.159,.38,.593,.756,.475,.29,.013,4.0),
 'golf6': (.052,.168,.365,.581,.753,.492,.30,.017,4.6),
 'golf7': (.049,.185,.386,.604,.759,.475,.32,.023,5.1),
 'passat':(.176,.335,.465,.619,.77,.478,.355,.022,5.2),
 'octavia':(.116,.314,.436,.61,.757,.48,.335,.019,5.0),
 'merc':(.164,.344,.47,.607,.739,.487,.38,.026,4.45),
 'clio':(.065,.206,.412,.56,.764,.46,.36,.034,3.95),
 'astra':(.068,.229,.43,.584,.765,.451,.35,.026,4.2),
 'tiguan':(.051,.165,.36,.628,.759,.52,.235,.018,5.65),
 'x1':(.061,.199,.411,.605,.737,.5,.276,.028,4.9),
 'x6':(.108,.341,.459,.602,.748,.524,.38,.037,4.8),
 'q5':(.066,.223,.403,.596,.749,.515,.271,.024,4.75),
 'q8':(.079,.287,.434,.597,.748,.516,.33,.034,5.3),
 'italia':(.181,.363,.479,.57,.804,.381,.44,.052,3.75),
 'huracan':(.17,.356,.457,.55,.822,.365,.495,.045,4.5),
 'm4':(.177,.405,.495,.605,.748,.47,.407,.046,4.87)
}

def design(name,sp):
    key='golf7' if name=='police' else name
    q=dict(sp,model=name)
    if key not in LINES:
        q.update(pend={'truck':9,'bus':12,'van':6.3}[key],tumble={'truck':.047,'bus':.012,'van':.144}[key])
        return q
    d,b,crest,r,c,h,taper,hip,corner=LINES[key]
    length=sp['L']
    height=max(z for _,z in sp['top'])
    sport=key in ('italia','huracan','m4')
    tall=height>1.55
    rear=.671 if sport else .65 if tall else .678
    hood=.704 if tall else .654 if sport else .68
    line=[(0,rear-.068),(.029,rear-.01),(d,rear),(d+.54*(b-d),.857),
          (b,.972),(crest,1),(r,.96),(c,hood),(c+.065,hood-.016),(.942,h+.093),(.986,h+.054),(1,h)]
    belt=[(0,rear-.103),(.08,rear-.014),(.245,rear+.001),(.545,hood-.064),
          (c,hood-.069),(.905,h+.071),(1,h-.038)]
    q.update(top=[(u*length,z*height) for u,z in line],belt=[(u*length,z*height) for u,z in belt],
             tumble=taper,hip=hip,pend=corner,ws=(r*length,c*length),bl=(d*length,b*length),
             width=[(u*length,x) for u,x in [(0,.902),(.07,.966),(.195,1),(.345,.971),(.556,.965),(.745,.993),(.833,1),(.96,.947),(1,.872)]])
    start=(d+.43*(b-d))*length
    stop=(c-.029)*length
    pillar=(.409 if sport else .455)*length
    q['wins']=[(start,pillar-.033),(pillar+.033,stop)]
    if key in ('italia','huracan'):q['wins']=[(.345*length,stop)]
    return q

def cross_section(y,w,base,b,h,sp,lod):
    # Rocker return, a concave door skin, wheel haunch and shoulder break.
    h=max(b+.024,h)
    dh=h-b
    crown=min(.058,dh*.56)
    xglass=w*.948-sp['tumble']*max(0,dh-crown)
    q=y/sp['L']+.5
    muscle=sp.get('hip',.012)
    haunch=muscle*(exp(-((q-.208)/.149)**2)+.7*exp(-((q-.803)/.107)**2))
    hi=min(b-.014,base+sp.get('trim',.055))
    hi=max(hi,base+.007)
    b=max(b,hi+.011)
    pts=[(0,base),(w*.79,base),(w*.91,base+.006),(w*.952,hi)]
    cat=['u','u','t']
    controls=[(.055,.969),(.14,.961),(.39,.96),(.68,.978),(.79,.989),(.842,.998),(.91,.997),(1,.957)]
    if lod:controls=[(.15,.96),(.76,.997),(1,.957)]
    for a,k in controls:
        pts.append((w*k+haunch*sin(a*pi*.6)-muscle*.46*sin(2*pi*a),hi+(b-hi)*a))
        cat.append('s')
    x=pts[-1][0]
    for j in range(1,6 if not lod else 4):
        u=j/(5 if not lod else 3)
        zz=b+u*(h-crown-b)
        pts.append((x+(xglass-x)*u+.012*sin(u*pi),zz))
        cat.append('w' if zz<sp.get('gt',99) else 'r')
    cr=(6,4,3)[lod]
    for j in range(1,cr+1):
        u=1-j/cr
        ridge=.012*exp(-((u-.65)/.13)**2) if q>.74 else 0
        pts.append((xglass*u,h-crown*u*u+ridge))
        cat.append('c')
    return pts,cat
