# Vehicles

`army.vhc` holds the ten vehicles: tank, rocket launcher, patrol truck, transport truck, motorcycle, landing boat, stealth jet, gunship, scout drone and alien skiff. They were modelled for this game in Blender. The motorcycle rider starts from the MakeHuman base body (CC0).

The file is one gzip of a short list followed by plain numbers. It keeps the right half of each vehicle, one wheel and one track link. `js/motor.js` mirrors and repeats them, works out the surface directions, and paints everything with one material. Team colours, sizes and paint are set in `RIDE` in `js/models.js`.
