# صورة الغرفة حول الكرة، لمعدنها
import bpy,sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import achieve; achieve.build(None,False); S=bpy.context.scene
for o in list(bpy.data.objects):
    if o.get('grp')=='center': bpy.data.objects.remove(o)
S.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='CUDA'; p.refresh_devices()
for d in p.devices: d.use=d.type=='CUDA'
S.cycles.device='GPU'; S.cycles.samples=96; S.cycles.use_denoising=True; S.render.resolution_x,S.render.resolution_y=1024,512; S.view_settings.view_transform='Standard'; c=bpy.data.cameras.new('c'); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; o.location=(0,0,2.45); o.rotation_euler=(math.radians(90),0,math.radians(-90)); S.render.filepath=os.path.abspath('env6.png'); bpy.ops.render.render(write_still=True)
